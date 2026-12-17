<?php
declare(strict_types=1);

function normaliseCollectionInput(array $input): array
{
    $stampId = filter_var($input['stamp_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($stampId === false) {
        throw new InvalidArgumentException('Seleccione um selo do catálogo.');
    }

    $status = (string) ($input['entry_status'] ?? 'owned');
    if (!in_array($status, ['owned', 'wanted'], true)) {
        throw new InvalidArgumentException('Estado da coleção inválido.');
    }

    $quantity = filter_var($input['quantity'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]);
    if ($quantity === false) {
        throw new InvalidArgumentException('A quantidade tem de ser um inteiro entre 1 e 65535.');
    }

    return [
        'stamp_id' => (int) $stampId,
        'entry_status' => $status,
        'quantity' => (int) $quantity,
        'item_condition' => nullableText($input, 'item_condition', 100),
        'acquired_on' => $status === 'owned' ? nullableDate($input, 'acquired_on') : null,
        'notes' => nullableText($input, 'notes', 65535),
    ];
}

function fetchCollectionRows(PDO $pdo, ?string $status = null, ?int $limit = null, int $offset = 0, ?int $entryId = null): array
{
    $where = [];
    $params = [];
    if ($status !== null) { $where[] = 'ce.entry_status = ?'; $params[] = $status; }
    if ($entryId !== null) { $where[] = 'ce.id = ?'; $params[] = $entryId; }
    $whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';
    $limitSql = $limit === null ? '' : ' LIMIT ' . max(1, $limit) . ' OFFSET ' . max(0, $offset);
    $statement = $pdo->prepare("SELECT ce.id, ce.stamp_id, ce.entry_status, ce.quantity, ce.item_condition,
                                ce.acquired_on, ce.notes, ce.created_at, ce.updated_at,
                                s.sequence_no, s.catalogue_name, s.catalogue_name_pt, s.denomination, s.currency_code, s.face_text,
                                s.currency_text,
                                i.id AS issue_id, i.title AS issue_title, i.title_pt AS issue_title_pt, i.issue_year,
                                pa.name AS administration_name,
                                (SELECT im.id FROM image im WHERE im.stamp_id = s.id AND im.image_role = 'thumbnail' ORDER BY im.id LIMIT 1) AS image_id,
                                (SELECT im.id FROM image im WHERE im.stamp_id = s.id ORDER BY CASE im.image_role WHEN 'thumbnail' THEN 0 ELSE 1 END, im.id LIMIT 1) AS any_image_id,
                                GROUP_CONCAT(DISTINCT t.canonical_name ORDER BY t.canonical_name SEPARATOR ', ') AS territories
                         FROM collection_entry ce
                         INNER JOIN stamp s ON s.id = ce.stamp_id
                         INNER JOIN issue i ON i.id = s.issue_id
                         INNER JOIN postal_administration pa ON pa.id = i.postal_administration_id
                         LEFT JOIN issue_territory it ON it.issue_id = i.id
                         LEFT JOIN territory t ON t.id = it.territory_id
                         {$whereSql}
                         GROUP BY ce.id, s.id, i.id, pa.id
                         ORDER BY ce.updated_at DESC, i.issue_year DESC, i.title, s.sequence_no{$limitSql}");
    $statement->execute($params);
    $rows = $statement->fetchAll();
    foreach ($rows as &$row) {
        foreach (['id', 'stamp_id', 'quantity', 'sequence_no', 'issue_id'] as $key) {
            $row[$key] = (int) $row[$key];
        }
        $row['issue_year'] = $row['issue_year'] === null ? null : (int) $row['issue_year'];
        $imageId = (int) ($row['image_id'] ?? $row['any_image_id'] ?? 0);
        $row['image_url'] = $imageId > 0 ? appUrl('/api/v1/images/' . $imageId) : null;
        unset($row['image_id'], $row['any_image_id']);
    }
    unset($row);
    return $rows;
}

function handleCollectionRoute(PDO $pdo, string $method, string $path): void
{
    if (!preg_match('#^/api/v1/collection(?:/(\d+))?$#', $path, $matches)) {
        return;
    }
    $id = isset($matches[1]) ? (int) $matches[1] : null;

    if ($method === 'GET') {
        if ($id !== null) {
            $rows = fetchCollectionRows($pdo, null, 1, 0, $id);
            foreach ($rows as $row) {
                if ($row['id'] === $id) {
                    respond(['data' => $row]);
                }
            }
            respond(['error' => ['code' => 'not_found', 'message' => 'Registo da coleção não encontrado.']], 404);
        }
        $status = (string) ($_GET['status'] ?? '');
        $statusFilter = in_array($status, ['owned', 'wanted'], true) ? $status : null;
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(250, max(1, (int) ($_GET['per_page'] ?? 25)));
        $count = $statusFilter === null ? $pdo->query('SELECT COUNT(*) FROM collection_entry') : $pdo->prepare('SELECT COUNT(*) FROM collection_entry WHERE entry_status = ?');
        if ($statusFilter !== null) $count->execute([$statusFilter]);
        $total = (int) $count->fetchColumn();
        $rows = fetchCollectionRows($pdo, $statusFilter, $perPage, ($page - 1) * $perPage);
        respond(['data' => $rows, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total]]);
    }

    if ($method === 'POST' && $id === null) {
        $values = normaliseCollectionInput(readJsonBody());
        $columns = array_keys($values);
        $statement = $pdo->prepare('INSERT INTO collection_entry (' . implode(', ', $columns) . ') VALUES (' . implode(', ', array_fill(0, count($columns), '?')) . ')');
        $statement->execute(array_values($values));
        respond(['data' => ['id' => (int) $pdo->lastInsertId(), ...$values]], 201);
    }

    if ($method === 'PUT' && $id !== null) {
        $values = normaliseCollectionInput(readJsonBody());
        $assignments = implode(', ', array_map(static fn (string $column): string => "{$column} = ?", array_keys($values)));
        $statement = $pdo->prepare("UPDATE collection_entry SET {$assignments} WHERE id = ?");
        $statement->execute([...array_values($values), $id]);
        if ($statement->rowCount() === 0) {
            $exists = $pdo->prepare('SELECT 1 FROM collection_entry WHERE id = ?');
            $exists->execute([$id]);
            if ($exists->fetchColumn() === false) {
                respond(['error' => ['code' => 'not_found', 'message' => 'Registo da coleção não encontrado.']], 404);
            }
        }
        respond(['data' => ['id' => $id, ...$values]]);
    }

    if ($method === 'DELETE' && $id !== null) {
        $statement = $pdo->prepare('DELETE FROM collection_entry WHERE id = ?');
        $statement->execute([$id]);
        if ($statement->rowCount() === 0) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Registo da coleção não encontrado.']], 404);
        }
        respond(['data' => ['deleted' => true, 'id' => $id]]);
    }

    header('Allow: GET, POST, PUT, DELETE');
    respond(['error' => ['code' => 'method_not_allowed', 'message' => 'Método não permitido para este endpoint.']], 405);
}
