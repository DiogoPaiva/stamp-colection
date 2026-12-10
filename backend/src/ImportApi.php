<?php
declare(strict_types=1);

function handleImportRoute(PDO $pdo, string $method, string $path): void
{
    if (preg_match('#^/api/v1/import-records/(\d+)/images/(\d+)$#', $path, $matches) && $method === 'GET') {
        $recordId = (int) $matches[1];
        $imageIndex = (int) $matches[2];
        $statement = $pdo->prepare('SELECT raw_payload FROM import_record WHERE id = ?');
        $statement->execute([$recordId]);
        $rawPayload = $statement->fetchColumn();
        $payload = $rawPayload === false ? null : json_decode((string) $rawPayload, true);
        $image = is_array($payload) ? ($payload['images'][$imageIndex] ?? null) : null;
        $relativePath = is_array($image) ? ($image['local_path'] ?? null) : null;
        if (!is_string($relativePath) || !str_starts_with($relativePath, 'storage/images/')) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Imagem local não encontrada.']], 404);
        }

        $imageRoot = realpath(dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'images');
        $imagePath = realpath(dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath));
        if ($imageRoot === false || $imagePath === false || !str_starts_with($imagePath, $imageRoot . DIRECTORY_SEPARATOR) || !is_file($imagePath)) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Imagem local não encontrada.']], 404);
        }

        $mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($imagePath);
        if (!is_string($mimeType) || !str_starts_with($mimeType, 'image/')) {
            respond(['error' => ['code' => 'invalid_image', 'message' => 'O ficheiro não é uma imagem.']], 415);
        }
        header('Content-Type: ' . $mimeType);
        header('Cache-Control: private, max-age=3600');
        header('X-Content-Type-Options: nosniff');
        readfile($imagePath);
        exit;
    }

    if ($method === 'GET' && $path === '/api/v1/import-batches') {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(250, max(1, (int) ($_GET['per_page'] ?? 25)));
        $offset = ($page - 1) * $perPage;
        $total = (int) $pdo->query('SELECT COUNT(*) FROM import_batch')->fetchColumn();
        $statement = $pdo->query("SELECT b.id, b.started_at, b.finished_at, b.batch_status, b.summary,
                                    s.title AS source_title, s.url AS source_url,
                                    COUNT(r.id) AS record_count,
                                    SUM(r.validation_status = 'pending') AS pending_count,
                                    SUM(r.validation_status = 'applied') AS applied_count,
                                    SUM(r.validation_status = 'rejected') AS rejected_count
                             FROM import_batch b
                             INNER JOIN data_source s ON s.id = b.source_id
                             LEFT JOIN import_record r ON r.import_batch_id = b.id
                             GROUP BY b.id, s.title, s.url
                             ORDER BY b.started_at DESC LIMIT {$perPage} OFFSET {$offset}");
        $rows = $statement->fetchAll();
        foreach ($rows as &$row) {
            foreach (['id', 'record_count', 'pending_count', 'applied_count', 'rejected_count'] as $key) {
                $row[$key] = (int) ($row[$key] ?? 0);
            }
        }
        unset($row);
        respond(['data' => $rows, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total]]);
    }

    if ($method === 'POST' && $path === '/api/v1/import-batches') {
        $input = readJsonBody();
        $sourceInput = $input['source'] ?? null;
        $records = $input['records'] ?? null;
        if (!is_array($sourceInput) || !is_array($records) || $records === [] || count($records) > 1000) {
            throw new InvalidArgumentException('O lote precisa de uma fonte e de 1 a 1000 registos.');
        }
        $sourceTitle = requiredText($sourceInput, 'title', 300);
        $sourceUrl = requiredText($sourceInput, 'url', 1000);
        if (!filter_var($sourceUrl, FILTER_VALIDATE_URL) || !str_starts_with($sourceUrl, 'https://')) {
            throw new InvalidArgumentException('A URL da fonte tem de ser HTTPS.');
        }
        $organisation = nullableText($sourceInput, 'organisation', 200);
        $licenceName = nullableText($sourceInput, 'licence_name', 200);
        $licenceUrl = nullableText($sourceInput, 'licence_url', 1000);
        $usageNotes = nullableText($sourceInput, 'usage_notes', 65535);

        $pdo->beginTransaction();
        try {
            $findSource = $pdo->prepare('SELECT id FROM data_source WHERE title = ? AND url = ? ORDER BY id LIMIT 1');
            $findSource->execute([$sourceTitle, $sourceUrl]);
            $sourceId = $findSource->fetchColumn();
            if ($sourceId === false) {
                $insertSource = $pdo->prepare("INSERT INTO data_source
                    (source_type, title, organisation, url, accessed_at, licence_name, licence_url, usage_notes)
                    VALUES ('website', ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?)");
                $insertSource->execute([$sourceTitle, $organisation, $sourceUrl, $licenceName, $licenceUrl, $usageNotes]);
                $sourceId = (int) $pdo->lastInsertId();
            } else {
                $sourceId = (int) $sourceId;
            }

            $batchSummary = nullableText($input, 'summary', 65535);
            $insertBatch = $pdo->prepare('INSERT INTO import_batch (source_id, summary) VALUES (?, ?)');
            $insertBatch->execute([$sourceId, $batchSummary]);
            $batchId = (int) $pdo->lastInsertId();

            $insertRecord = $pdo->prepare('INSERT INTO import_record
                (import_batch_id, external_identifier, raw_payload, validation_status)
                VALUES (?, ?, ?, \'pending\')');
            foreach ($records as $record) {
                if (!is_array($record)) {
                    throw new InvalidArgumentException('Cada registo do lote tem de ser um objecto JSON.');
                }
                $identifier = nullableText($record, 'external_identifier', 300);
                $rawPayload = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
                $insertRecord->execute([$batchId, $identifier, $rawPayload]);
            }
            $pdo->commit();
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }

        respond(['data' => ['id' => $batchId, 'record_count' => count($records), 'batch_status' => 'pending']], 201);
    }

    if (preg_match('#^/api/v1/import-batches/(\d+)$#', $path, $matches) && $method === 'GET') {
        $batchId = (int) $matches[1];
        $batchStatement = $pdo->prepare("SELECT b.id, b.started_at, b.finished_at, b.batch_status, b.summary,
                                                s.title AS source_title, s.organisation AS source_organisation,
                                                s.url AS source_url, s.licence_name, s.licence_url, s.usage_notes
                                         FROM import_batch b INNER JOIN data_source s ON s.id = b.source_id
                                         WHERE b.id = ?");
        $batchStatement->execute([$batchId]);
        $batch = $batchStatement->fetch();
        if ($batch === false) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Lote não encontrado.']], 404);
        }
        $recordsPage = max(1, (int) ($_GET['records_page'] ?? 1));
        $recordsPerPage = min(250, max(1, (int) ($_GET['records_per_page'] ?? 25)));
        $recordCountStatement = $pdo->prepare('SELECT COUNT(*) FROM import_record WHERE import_batch_id = ?');
        $recordCountStatement->execute([$batchId]);
        $recordsTotal = (int) $recordCountStatement->fetchColumn();
        $recordStatement = $pdo->prepare('SELECT id, external_identifier, raw_payload, target_issue_id,
                                                 target_stamp_id, validation_status, validation_messages, created_at
                                          FROM import_record WHERE import_batch_id = ? ORDER BY id LIMIT ' . $recordsPerPage . ' OFFSET ' . (($recordsPage - 1) * $recordsPerPage));
        $recordStatement->execute([$batchId]);
        $records = $recordStatement->fetchAll();
        foreach ($records as &$record) {
            $record['id'] = (int) $record['id'];
            $record['target_issue_id'] = $record['target_issue_id'] === null ? null : (int) $record['target_issue_id'];
            $record['target_stamp_id'] = $record['target_stamp_id'] === null ? null : (int) $record['target_stamp_id'];
            $record['payload'] = json_decode($record['raw_payload'], true);
            unset($record['raw_payload']);
        }
        unset($record);
        respond(['data' => ['batch' => $batch, 'records' => $records, 'records_meta' => ['page' => $recordsPage, 'per_page' => $recordsPerPage, 'total' => $recordsTotal]]]);
    }

    if (preg_match('#^/api/v1/import-records/(\d+)$#', $path, $matches) && $method === 'PUT') {
        $recordId = (int) $matches[1];
        $input = readJsonBody();
        if (($input['validation_status'] ?? null) !== 'rejected') {
            throw new InvalidArgumentException('O único estado manual permitido nesta operação é rejected.');
        }
        $statement = $pdo->prepare("UPDATE import_record SET validation_status = 'rejected', validation_messages = ?
                                    WHERE id = ? AND validation_status = 'pending'");
        $statement->execute([nullableText($input, 'validation_messages', 65535) ?? 'Rejeitado manualmente.', $recordId]);
        if ($statement->rowCount() === 0) {
            respond(['error' => ['code' => 'not_found_or_processed', 'message' => 'Registo inexistente ou já processado.']], 409);
        }
        respond(['data' => ['id' => $recordId, 'validation_status' => 'rejected']]);
    }

    if (preg_match('#^/api/v1/import-records/(\d+)/apply$#', $path, $matches) && $method === 'POST') {
        $recordId = (int) $matches[1];
        $input = readJsonBody();
        $statement = $pdo->prepare("SELECT r.import_batch_id, r.raw_payload, r.external_identifier, r.validation_status,
                                           b.source_id
                                    FROM import_record r INNER JOIN import_batch b ON b.id = r.import_batch_id
                                    WHERE r.id = ?");
        $statement->execute([$recordId]);
        $record = $statement->fetch();
        if ($record === false || $record['validation_status'] !== 'pending') {
            respond(['error' => ['code' => 'not_found_or_processed', 'message' => 'Registo inexistente ou já processado.']], 409);
        }
        $payload = json_decode($record['raw_payload'], true);
        if (!is_array($payload)) {
            throw new InvalidArgumentException('O registo de origem não contém um objecto válido.');
        }
        $fields = is_array($payload['fields'] ?? null) ? $payload['fields'] : [];
        $title = requiredText(['title' => $payload['title'] ?? ($fields['title'] ?? '')], 'title', 240);
        $issueYear = nullableYear(['issue_year' => $fields['issue_year'] ?? ''], 'issue_year');
        $issueValues = normaliseCatalogInput('issues', [
            'postal_administration_id' => $input['postal_administration_id'] ?? null,
            'title' => $title,
            'issue_year' => $issueYear,
            'issue_date' => '',
            'purpose' => '',
            'historical_notes' => '',
            'design_notes' => '',
            'record_status' => 'draft',
        ]);
        $territoryIds = $input['territory_ids'] ?? [];
        if (!is_array($territoryIds)) {
            throw new InvalidArgumentException('A lista de territórios tem formato inválido.');
        }

        $pdo->beginTransaction();
        try {
            $columns = array_keys($issueValues);
            $insertIssue = $pdo->prepare('INSERT INTO issue (' . implode(', ', $columns) . ') VALUES (' . implode(', ', array_fill(0, count($columns), '?')) . ')');
            $insertIssue->execute(array_values($issueValues));
            $issueId = (int) $pdo->lastInsertId();
            replaceIssueTerritories($pdo, $issueId, $territoryIds);

            $observedValue = json_encode([
                'title' => $title,
                'issue_year' => $issueYear,
                'issue_date_text' => $fields['issue_date_text'] ?? null,
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
            $sourceLink = $pdo->prepare("INSERT INTO issue_source
                (issue_id, source_id, fields_supported, source_locator, observed_value, verification_status, verified_at)
                VALUES (?, ?, 'title, issue_year', ?, ?, 'verified', CURRENT_TIMESTAMP)");
            $sourceLink->execute([$issueId, (int) $record['source_id'], $record['external_identifier'], $observedValue]);

            $markApplied = $pdo->prepare("UPDATE import_record SET target_issue_id = ?, validation_status = 'applied'
                                          WHERE id = ? AND validation_status = 'pending'");
            $markApplied->execute([$issueId, $recordId]);
            $updateBatch = $pdo->prepare("UPDATE import_batch SET batch_status = 'reviewed' WHERE id = ? AND batch_status = 'pending'");
            $updateBatch->execute([(int) $record['import_batch_id']]);
            $pdo->commit();
        } catch (Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }

        respond(['data' => ['record_id' => $recordId, 'issue_id' => $issueId, 'validation_status' => 'applied']], 201);
    }
}
