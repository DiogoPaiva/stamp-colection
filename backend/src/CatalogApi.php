<?php
declare(strict_types=1);

/** @return array<string, mixed> */
function readJsonBody(): array
{
    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody === false ? '' : $rawBody, true);
    if (!is_array($body)) {
        throw new InvalidArgumentException('Corpo JSON inválido: ' . json_last_error_msg());
    }

    return $body;
}

function nullableText(array $input, string $key, int $maxLength): ?string
{
    $value = trim((string) ($input[$key] ?? ''));
    if ($value === '') {
        return null;
    }
    if (mb_strlen($value) > $maxLength) {
        throw new InvalidArgumentException("O campo {$key} excede o limite de {$maxLength} caracteres.");
    }

    return $value;
}

function requiredText(array $input, string $key, int $maxLength): string
{
    $value = nullableText($input, $key, $maxLength);
    if ($value === null) {
        throw new InvalidArgumentException("O campo {$key} é obrigatório.");
    }

    return $value;
}

function nullableYear(array $input, string $key): ?int
{
    $value = trim((string) ($input[$key] ?? ''));
    if ($value === '') {
        return null;
    }

    if (!ctype_digit($value) || (int) $value < 1 || (int) $value > 9999) {
        throw new InvalidArgumentException("O campo {$key} tem de ser um ano entre 1 e 9999.");
    }

    return (int) $value;
}

function nullableQuantity(array $input, string $key): ?int
{
    $value = trim((string) ($input[$key] ?? ''));
    if ($value === '') {
        return null;
    }
    if (!ctype_digit($value) || (int) $value < 0 || (float) $value > PHP_INT_MAX) {
        throw new InvalidArgumentException("O campo {$key} tem de ser um inteiro não negativo.");
    }

    return (int) $value;
}

function nullableNumber(array $input, string $key, int $scale = 4): ?string
{
    $value = trim((string) ($input[$key] ?? ''));
    if ($value === '') {
        return null;
    }
    if (!is_numeric($value)) {
        throw new InvalidArgumentException("O campo {$key} tem de ser numérico.");
    }

    $number = (float) $value;
    if (!is_finite($number) || $number < 0 || strlen((string) (str_contains($value, '.') ? explode('.', $value, 2)[1] : '')) > $scale) {
        throw new InvalidArgumentException("O campo {$key} não é um valor válido.");
    }

    return $value;
}

function nullableMoney(array $input, string $key): ?string
{
    $value = trim((string) ($input[$key] ?? ''));
    if (str_contains($value, ',') && str_contains($value, '.')) {
        throw new InvalidArgumentException("O campo {$key} tem de usar apenas uma separadora decimal.");
    }

    $input[$key] = str_replace(',', '.', $value);
    return nullableNumber($input, $key, 2);
}

function nullableDate(array $input, string $key): ?string
{
    $value = trim((string) ($input[$key] ?? ''));
    if ($value === '') {
        return null;
    }
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if ($date === false || $date->format('Y-m-d') !== $value) {
        throw new InvalidArgumentException("O campo {$key} tem de ser uma data válida.");
    }

    return $value;
}

function normaliseCatalogInput(string $resource, array $input): array
{
    if ($resource === 'territories') {
        return [
            'code' => requiredText($input, 'code', 64),
            'canonical_name' => requiredText($input, 'canonical_name', 200),
            'notes' => nullableText($input, 'notes', 65535),
        ];
    }

    if ($resource === 'administrations') {
        $startYear = nullableYear($input, 'start_year');
        $endYear = nullableYear($input, 'end_year');
        if ($startYear !== null && $endYear !== null && $endYear < $startYear) {
            throw new InvalidArgumentException('O ano final da administração não pode preceder o ano inicial.');
        }

        return [
            'code' => requiredText($input, 'code', 64),
            'name' => requiredText($input, 'name', 200),
            'start_year' => $startYear,
            'end_year' => $endYear,
            'notes' => nullableText($input, 'notes', 65535),
        ];
    }

    if ($resource === 'issues') {
        $administrationId = filter_var($input['postal_administration_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($administrationId === false) {
            throw new InvalidArgumentException('Seleccione uma administração postal.');
        }
        $status = (string) ($input['record_status'] ?? 'draft');
        if (!in_array($status, ['draft', 'reviewed', 'published'], true)) {
            throw new InvalidArgumentException('Estado da emissão inválido.');
        }

        return [
            'postal_administration_id' => (int) $administrationId,
            'title' => requiredText($input, 'title', 240),
            'title_pt' => nullableText($input, 'title_pt', 240),
            'issue_year' => nullableYear($input, 'issue_year'),
            'issue_date' => nullableDate($input, 'issue_date'),
            'purpose' => nullableText($input, 'purpose', 240),
            'historical_notes' => nullableText($input, 'historical_notes', 65535),
            'design_notes' => nullableText($input, 'design_notes', 65535),
            'record_status' => $status,
        ];
    }

    if ($resource === 'stamps') {
        $issueId = filter_var($input['issue_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $sequence = filter_var($input['sequence_no'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]);
        if ($issueId === false) {
            throw new InvalidArgumentException('Seleccione uma emissão.');
        }
        if ($sequence === false) {
            throw new InvalidArgumentException('O número de ordem tem de ser um inteiro positivo.');
        }
        $status = (string) ($input['record_status'] ?? 'draft');
        if (!in_array($status, ['draft', 'reviewed', 'published'], true)) {
            throw new InvalidArgumentException('Estado do selo inválido.');
        }
        $quantity = nullableQuantity($input, 'quantity_issued');
        $catalogueValue = nullableMoney($input, 'catalogue_value');
        $collectorValue = nullableMoney($input, 'collector_value');

        return [
            'issue_id' => (int) $issueId,
            'sequence_no' => (int) $sequence,
            'afinsa_number' => nullableText($input, 'afinsa_number', 100),
            'catalogue_name' => nullableText($input, 'catalogue_name', 200),
            'catalogue_name_pt' => nullableText($input, 'catalogue_name_pt', 200),
            'denomination' => nullableNumber($input, 'denomination'),
            'currency_code' => nullableText($input, 'currency_code', 3),
            'currency_text' => nullableText($input, 'currency_text', 100),
            'face_text' => nullableText($input, 'face_text', 100),
            'catalogue_value' => $catalogueValue,
            'catalogue_value_source' => $catalogueValue === null ? null : nullableText($input, 'catalogue_value_source', 100),
            'catalogue_value_year' => $catalogueValue === null ? null : nullableYear($input, 'catalogue_value_year'),
            'collector_value' => $collectorValue,
            'collector_value_source' => $collectorValue === null ? null : nullableText($input, 'collector_value_source', 100),
            'collector_value_year' => $collectorValue === null ? null : nullableYear($input, 'collector_value_year'),
            'surcharge' => nullableNumber($input, 'surcharge'),
            'colour_description' => nullableText($input, 'colour_description', 200),
            'printing_process' => nullableText($input, 'printing_process', 160),
            'perforation' => nullableText($input, 'perforation', 100),
            'width_mm' => nullableNumber($input, 'width_mm', 2),
            'height_mm' => nullableNumber($input, 'height_mm', 2),
            'designer' => nullableText($input, 'designer', 200),
            'engraver' => nullableText($input, 'engraver', 200),
            'printer' => nullableText($input, 'printer', 200),
            'quantity_issued' => $quantity,
            'technical_notes' => nullableText($input, 'technical_notes', 65535),
            'record_status' => $status,
        ];
    }

    throw new InvalidArgumentException('Tipo de registo desconhecido.');
}

function fetchCatalogRows(PDO $pdo, string $resource): array
{
    if ($resource === 'territories') {
        return $pdo->query('SELECT id, code, canonical_name, notes FROM territory ORDER BY canonical_name')->fetchAll();
    }

    if ($resource === 'administrations') {
        $rows = $pdo->query('SELECT id, code, name, start_year, end_year, notes FROM postal_administration ORDER BY name')->fetchAll();
        $links = $pdo->query('SELECT at.postal_administration_id, at.territory_id, at.start_year, at.end_year,
                                     at.relationship_notes, t.canonical_name AS territory_name
                              FROM administration_territory at
                              INNER JOIN territory t ON t.id = at.territory_id
                              ORDER BY t.canonical_name')->fetchAll();
        $byAdministration = [];
        foreach ($links as $link) {
            $id = (int) $link['postal_administration_id'];
            $link['territory_id'] = (int) $link['territory_id'];
            unset($link['postal_administration_id']);
            $byAdministration[$id][] = $link;
        }
        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['territory_links'] = $byAdministration[$row['id']] ?? [];
        }
        unset($row);
        return $rows;
    }

    if ($resource === 'issues') {
        $statement = $pdo->query("SELECT i.id, i.postal_administration_id, i.title, i.title_pt, i.issue_year, i.issue_date,
                                         i.purpose, i.historical_notes, i.design_notes, i.record_status,
                                         pa.name AS administration_name,
                                         COUNT(DISTINCT st.id) AS stamp_count,
                                         GROUP_CONCAT(DISTINCT t.canonical_name ORDER BY t.canonical_name SEPARATOR ', ') AS territories,
                                         GROUP_CONCAT(DISTINCT it.territory_id ORDER BY it.territory_id) AS territory_ids
                                  FROM issue i
                                  INNER JOIN postal_administration pa ON pa.id = i.postal_administration_id
                                  LEFT JOIN issue_territory it ON it.issue_id = i.id
                                  LEFT JOIN territory t ON t.id = it.territory_id
                                  LEFT JOIN stamp st ON st.issue_id = i.id
                                  GROUP BY i.id, pa.name
                                  ORDER BY i.issue_year DESC, i.title");
        $rows = $statement->fetchAll();
        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['postal_administration_id'] = (int) $row['postal_administration_id'];
            $row['issue_year'] = $row['issue_year'] === null ? null : (int) $row['issue_year'];
            $row['stamp_count'] = (int) $row['stamp_count'];
            $row['territory_ids'] = $row['territory_ids'] === null ? [] : array_map('intval', explode(',', $row['territory_ids']));
        }
        unset($row);
        return $rows;
    }

    if ($resource === 'stamps') {
        $rows = $pdo->query("SELECT s.*, i.title AS issue_title, i.title_pt AS issue_title_pt, i.issue_year,
                                    (SELECT im.id FROM image im WHERE im.stamp_id = s.id AND im.image_role = 'thumbnail' ORDER BY im.id LIMIT 1) AS image_id,
                                    (SELECT im.id FROM image im WHERE im.stamp_id = s.id ORDER BY CASE im.image_role WHEN 'thumbnail' THEN 0 ELSE 1 END, im.id LIMIT 1) AS any_image_id
                             FROM stamp s INNER JOIN issue i ON i.id = s.issue_id
                             ORDER BY i.issue_year DESC, i.title, s.sequence_no")->fetchAll();
        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['issue_id'] = (int) $row['issue_id'];
            $row['sequence_no'] = (int) $row['sequence_no'];
            $imageId = (int) ($row['image_id'] ?? $row['any_image_id'] ?? 0);
            $row['image_url'] = $imageId > 0 ? appUrl('/api/v1/images/' . $imageId) : null;
            unset($row['image_id'], $row['any_image_id']);
        }
        unset($row);
        return $rows;
    }

    return [];
}

function fetchCatalogRow(PDO $pdo, string $resource, int $id): ?array
{
    if ($resource === 'issues') {
        $statement = $pdo->prepare("SELECT i.id, i.postal_administration_id, i.title, i.title_pt, i.issue_year, i.issue_date,
                                           i.purpose, i.historical_notes, i.design_notes, i.record_status,
                                           pa.name AS administration_name,
                                           (SELECT COUNT(*) FROM stamp st WHERE st.issue_id = i.id) AS stamp_count,
                                           (SELECT GROUP_CONCAT(DISTINCT t.canonical_name ORDER BY t.canonical_name SEPARATOR ', ')
                                            FROM issue_territory it JOIN territory t ON t.id = it.territory_id WHERE it.issue_id = i.id) AS territories,
                                           (SELECT GROUP_CONCAT(DISTINCT it.territory_id ORDER BY it.territory_id)
                                            FROM issue_territory it WHERE it.issue_id = i.id) AS territory_ids
                                    FROM issue i JOIN postal_administration pa ON pa.id = i.postal_administration_id WHERE i.id = ?");
        $statement->execute([$id]);
        $row = $statement->fetch();
        if ($row === false) return null;
        $row['id'] = (int) $row['id'];
        $row['postal_administration_id'] = (int) $row['postal_administration_id'];
        $row['issue_year'] = $row['issue_year'] === null ? null : (int) $row['issue_year'];
        $row['stamp_count'] = (int) $row['stamp_count'];
        $row['territory_ids'] = $row['territory_ids'] === null ? [] : array_map('intval', explode(',', $row['territory_ids']));
        return $row;
    }
    if ($resource === 'stamps') {
        $statement = $pdo->prepare("SELECT s.*, i.title AS issue_title, i.title_pt AS issue_title_pt, i.issue_year,
                                           (SELECT scr.catalogue_number FROM stamp_catalog_reference scr
                                            JOIN catalog_reference cr ON cr.id = scr.catalog_reference_id
                                            WHERE scr.stamp_id = s.id AND cr.name = 'Afinsa' ORDER BY scr.id LIMIT 1) AS afinsa_number,
                                           COALESCE((SELECT SUM(ce.quantity) FROM collection_entry ce WHERE ce.stamp_id = s.id AND ce.entry_status = 'owned'), 0) AS owned_quantity
                                    FROM stamp s JOIN issue i ON i.id = s.issue_id WHERE s.id = ?");
        $statement->execute([$id]);
        $row = $statement->fetch();
        if ($row === false) return null;
        foreach (['id', 'issue_id', 'sequence_no', 'issue_year', 'quantity_issued', 'owned_quantity'] as $field) if ($row[$field] !== null) $row[$field] = (int) $row[$field];
        return $row;
    }
    $rows = fetchCatalogRows($pdo, $resource);
    foreach ($rows as $row) {
        if ((int) $row['id'] === $id) {
            if ($resource === 'administrations') {
                $row['territory_links'] = array_map(static function (array $link): array {
                    unset($link['territory_name']);
                    return $link;
                }, $row['territory_links']);
            }
            return $row;
        }
    }

    return null;
}

function replaceAdministrationTerritories(PDO $pdo, int $administrationId, array $links): void
{
    $pdo->prepare('DELETE FROM administration_territory WHERE postal_administration_id = ?')->execute([$administrationId]);
    $insert = $pdo->prepare('INSERT INTO administration_territory
        (postal_administration_id, territory_id, start_year, end_year, relationship_notes)
        VALUES (?, ?, ?, ?, ?)');
    foreach ($links as $link) {
        if (!is_array($link)) {
            throw new InvalidArgumentException('As relações territoriais têm formato inválido.');
        }
        $territoryId = filter_var($link['territory_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($territoryId === false) {
            throw new InvalidArgumentException('Cada relação tem de indicar um território.');
        }
        $startYear = nullableYear($link, 'start_year');
        $endYear = nullableYear($link, 'end_year');
        if ($startYear !== null && $endYear !== null && $endYear < $startYear) {
            throw new InvalidArgumentException('O ano final da relação territorial não pode preceder o ano inicial.');
        }
        $insert->execute([
            $administrationId,
            (int) $territoryId,
            $startYear,
            $endYear,
            nullableText($link, 'relationship_notes', 65535),
        ]);
    }
}

function replaceIssueTerritories(PDO $pdo, int $issueId, array $territoryIds): void
{
    $pdo->prepare('DELETE FROM issue_territory WHERE issue_id = ?')->execute([$issueId]);
    $insert = $pdo->prepare('INSERT INTO issue_territory (issue_id, territory_id) VALUES (?, ?)');
    foreach (array_unique($territoryIds) as $territoryId) {
        $validatedId = filter_var($territoryId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($validatedId === false) {
            throw new InvalidArgumentException('A lista de territórios contém um identificador inválido.');
        }
        $insert->execute([$issueId, (int) $validatedId]);
    }
}

function saveAfinsaReference(PDO $pdo, int $stampId, ?string $number): void
{
    $catalogue = $pdo->query("SELECT id FROM catalog_reference WHERE name = 'Afinsa' ORDER BY id LIMIT 1");
    $catalogueId = $catalogue->fetchColumn();
    if ($catalogueId === false) return;
    $pdo->prepare('DELETE FROM stamp_catalog_reference WHERE stamp_id = ? AND catalog_reference_id = ?')->execute([$stampId, $catalogueId]);
    if ($number !== null) {
        $pdo->prepare('INSERT INTO stamp_catalog_reference (stamp_id, catalog_reference_id, catalogue_number) VALUES (?, ?, ?)')
            ->execute([$stampId, $catalogueId, $number]);
    }
}

function handleCatalogRoute(PDO $pdo, string $method, string $path): bool
{
    if (!preg_match('#^/api/v1/(territories|administrations|issues|stamps)(?:/(\d+))?$#', $path, $matches)) {
        return false;
    }

    $resource = $matches[1];
    $id = isset($matches[2]) ? (int) $matches[2] : null;
    $table = match ($resource) {
        'territories' => 'territory',
        'administrations' => 'postal_administration',
        'issues' => 'issue',
        'stamps' => 'stamp',
    };

    if ($method === 'GET') {
        if ($id !== null) {
            $row = fetchCatalogRow($pdo, $resource, $id);
            if ($row === null) {
                respond(['error' => ['code' => 'not_found', 'message' => 'Registo não encontrado.']], 404);
            }
            respond(['data' => $row]);
        }
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(250, max(1, (int) ($_GET['per_page'] ?? 25)));
        $offset = ($page - 1) * $perPage;
        $query = trim((string) ($_GET['q'] ?? ''));
        if ($resource === 'issues') {
            $where = [];
            $params = [];
            $year = isset($_GET['year']) && ctype_digit((string) $_GET['year']) ? (int) $_GET['year'] : null;
            $territoryId = isset($_GET['territory_id']) && ctype_digit((string) $_GET['territory_id']) ? (int) $_GET['territory_id'] : null;
            if ($year !== null) { $where[] = 'i.issue_year = ?'; $params[] = $year; }
            if ($territoryId !== null) { $where[] = 'EXISTS (SELECT 1 FROM issue_territory fit WHERE fit.issue_id = i.id AND fit.territory_id = ?)'; $params[] = $territoryId; }
            if ($query !== '') { $where[] = '(i.title LIKE ? OR i.title_pt LIKE ? OR i.purpose LIKE ? OR i.historical_notes LIKE ? OR pa.name LIKE ?)'; array_push($params, ...array_fill(0, 5, '%' . $query . '%')); }
            $whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';
            $count = $pdo->prepare('SELECT COUNT(*) FROM issue i INNER JOIN postal_administration pa ON pa.id = i.postal_administration_id' . $whereSql);
            $count->execute($params);
            $total = (int) $count->fetchColumn();
            $list = $pdo->prepare("SELECT i.id, i.postal_administration_id, i.title, i.title_pt, i.issue_year, i.issue_date, i.purpose,
                                          i.historical_notes, i.design_notes, i.record_status, pa.name AS administration_name,
                                          (SELECT COUNT(*) FROM stamp st WHERE st.issue_id = i.id) AS stamp_count,
                                          (SELECT GROUP_CONCAT(DISTINCT t.canonical_name ORDER BY t.canonical_name SEPARATOR ', ')
                                           FROM issue_territory it JOIN territory t ON t.id = it.territory_id WHERE it.issue_id = i.id) AS territories,
                                          (SELECT GROUP_CONCAT(DISTINCT it.territory_id ORDER BY it.territory_id)
                                           FROM issue_territory it WHERE it.issue_id = i.id) AS territory_ids
                                   FROM issue i INNER JOIN postal_administration pa ON pa.id = i.postal_administration_id{$whereSql}
                                   ORDER BY i.issue_year DESC, i.title LIMIT {$perPage} OFFSET {$offset}");
            $list->execute($params);
            $rows = $list->fetchAll();
            foreach ($rows as &$row) {
                $row['id'] = (int) $row['id'];
                $row['postal_administration_id'] = (int) $row['postal_administration_id'];
                $row['issue_year'] = $row['issue_year'] === null ? null : (int) $row['issue_year'];
                $row['stamp_count'] = (int) $row['stamp_count'];
                $row['territory_ids'] = $row['territory_ids'] === null ? [] : array_map('intval', explode(',', $row['territory_ids']));
            }
            unset($row);
            $catalogueTotal = (int) $pdo->query('SELECT COUNT(*) FROM issue')->fetchColumn();
            respond(['data' => $rows, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_catalog' => $catalogueTotal]]);
        }
        if ($resource === 'stamps') {
            $whereSql = '';
            $params = [];
            $collectionFilter = (string) ($_GET['collection_filter'] ?? '');
            if ($collectionFilter === 'missing') $whereSql = " WHERE NOT EXISTS (SELECT 1 FROM collection_entry ce WHERE ce.stamp_id = s.id AND ce.entry_status = 'owned')";
            if ($collectionFilter === 'owned') $whereSql = " WHERE EXISTS (SELECT 1 FROM collection_entry ce WHERE ce.stamp_id = s.id AND ce.entry_status = 'owned')";
            if ($query !== '') {
                $whereSql .= ($whereSql === '' ? ' WHERE ' : ' AND ') . '(s.catalogue_name LIKE ? OR s.catalogue_name_pt LIKE ? OR s.face_text LIKE ? OR i.title LIKE ? OR i.title_pt LIKE ? OR s.technical_notes LIKE ?)';
                $params = array_fill(0, 6, '%' . $query . '%');
            }
            $count = $pdo->prepare('SELECT COUNT(*) FROM stamp s INNER JOIN issue i ON i.id = s.issue_id' . $whereSql);
            $count->execute($params);
            $total = (int) $count->fetchColumn();
            $list = $pdo->prepare("SELECT s.*, i.title AS issue_title, i.title_pt AS issue_title_pt, i.issue_year,
                                          COALESCE((SELECT SUM(ce.quantity) FROM collection_entry ce WHERE ce.stamp_id = s.id AND ce.entry_status = 'owned'), 0) AS owned_quantity,
                                          (SELECT im.id FROM image im WHERE im.stamp_id = s.id AND im.image_role = 'thumbnail' ORDER BY im.id LIMIT 1) AS image_id,
                                          (SELECT im.id FROM image im WHERE im.stamp_id = s.id ORDER BY CASE im.image_role WHEN 'thumbnail' THEN 0 ELSE 1 END, im.id LIMIT 1) AS any_image_id
                                   FROM stamp s INNER JOIN issue i ON i.id = s.issue_id{$whereSql}
                                   ORDER BY i.issue_year DESC, i.title, s.sequence_no LIMIT {$perPage} OFFSET {$offset}");
            $list->execute($params);
            $rows = $list->fetchAll();
            foreach ($rows as &$row) {
                foreach (['id', 'issue_id', 'sequence_no', 'issue_year', 'quantity_issued', 'owned_quantity'] as $field) if ($row[$field] !== null) $row[$field] = (int) $row[$field];
                $imageId = (int) ($row['image_id'] ?? $row['any_image_id'] ?? 0);
                $row['image_url'] = $imageId > 0 ? appUrl('/api/v1/images/' . $imageId) : null;
                unset($row['image_id'], $row['any_image_id']);
            }
            unset($row);
            respond(['data' => $rows, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total]]);
        }

        $rows = fetchCatalogRows($pdo, $resource);
        if ($query !== '') $rows = array_values(array_filter($rows, static fn (array $row): bool => stripos(json_encode($row, JSON_UNESCAPED_UNICODE) ?: '', $query) !== false));
        $total = count($rows);
        respond(['data' => array_slice($rows, $offset, $perPage), 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total]]);
    }

    if ($method === 'POST' && $id === null) {
        $input = readJsonBody();
        $values = normaliseCatalogInput($resource, $input);
        $afinsaNumber = $values['afinsa_number'] ?? null;
        unset($values['afinsa_number']);
        $columns = array_keys($values);
        $columnSql = implode(', ', $columns);
        $placeholderSql = implode(', ', array_fill(0, count($columns), '?'));

        $pdo->beginTransaction();
        try {
            $statement = $pdo->prepare("INSERT INTO {$table} ({$columnSql}) VALUES ({$placeholderSql})");
            $statement->execute(array_values($values));
            $newId = (int) $pdo->lastInsertId();

            if ($resource === 'administrations' && isset($input['territory_links'])) {
                if (!is_array($input['territory_links'])) {
                    throw new InvalidArgumentException('As relações territoriais têm formato inválido.');
                }
                replaceAdministrationTerritories($pdo, $newId, $input['territory_links']);
            }
            if ($resource === 'issues' && isset($input['territory_ids'])) {
                if (!is_array($input['territory_ids'])) {
                    throw new InvalidArgumentException('A lista de territórios tem formato inválido.');
                }
                replaceIssueTerritories($pdo, $newId, $input['territory_ids']);
            }
            if ($resource === 'stamps' && array_key_exists('afinsa_number', $input)) {
                saveAfinsaReference($pdo, $newId, $afinsaNumber);
            }
            $pdo->commit();
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
        respond(['data' => fetchCatalogRow($pdo, $resource, $newId)], 201);
    }

    if ($method === 'PUT' && $id !== null) {
        if (fetchCatalogRow($pdo, $resource, $id) === null) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Registo não encontrado.']], 404);
        }
        $input = readJsonBody();
        $values = normaliseCatalogInput($resource, $input);
        $afinsaNumber = $values['afinsa_number'] ?? null;
        unset($values['afinsa_number']);
        $assignments = implode(', ', array_map(static fn (string $column): string => "{$column} = ?", array_keys($values)));

        $pdo->beginTransaction();
        try {
            $statement = $pdo->prepare("UPDATE {$table} SET {$assignments} WHERE id = ?");
            $statement->execute([...array_values($values), $id]);

            if ($resource === 'administrations' && array_key_exists('territory_links', $input)) {
                if (!is_array($input['territory_links'])) {
                    throw new InvalidArgumentException('As relações territoriais têm formato inválido.');
                }
                replaceAdministrationTerritories($pdo, $id, $input['territory_links']);
            }
            if ($resource === 'issues' && array_key_exists('territory_ids', $input)) {
                if (!is_array($input['territory_ids'])) {
                    throw new InvalidArgumentException('A lista de territórios tem formato inválido.');
                }
                replaceIssueTerritories($pdo, $id, $input['territory_ids']);
            }
            if ($resource === 'stamps' && array_key_exists('afinsa_number', $input)) {
                saveAfinsaReference($pdo, $id, $afinsaNumber);
            }
            $pdo->commit();
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
        respond(['data' => fetchCatalogRow($pdo, $resource, $id)]);
    }

    if ($method === 'DELETE' && $id !== null) {
        $table = match ($resource) {
            'territories' => 'territory',
            'administrations' => 'postal_administration',
            'issues' => 'issue',
            'stamps' => 'stamp',
        };
        $statement = $pdo->prepare("DELETE FROM {$table} WHERE id = ?");
        $statement->execute([$id]);
        if ($statement->rowCount() === 0) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Registo não encontrado.']], 404);
        }
        respond(['data' => ['deleted' => true, 'id' => $id]]);
    }

    respond(['error' => ['code' => 'method_not_allowed', 'message' => 'Método não permitido para este endpoint.']], 405);
}
