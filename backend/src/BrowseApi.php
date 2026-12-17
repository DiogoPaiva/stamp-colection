<?php
declare(strict_types=1);

const TERRITORY_FLAGS = [
    'portugal' => '🇵🇹', 'azores' => '🇵🇹', 'madeira' => '🇵🇹', 'angra' => '🇵🇹',
    'horta' => '🇵🇹', 'ponta_delgada' => '🇵🇹', 'funchal' => '🇵🇹', 'angola' => '🇦🇴',
    'cape_verde' => '🇨🇻', 'guinea_independent' => '🇬🇳', 'guinea_bissau' => '🇬🇼',
    'portuguese_guinea' => '🇬🇼', 'mozambique' => '🇲🇿', 'mozambique_company' => '🇲🇿',
    'nyassa' => '🇲🇼', 'inhambane' => '🇲🇿', 'quelimane' => '🇲🇿', 'tete' => '🇲🇿',
    'zambezia' => '🇲🇿', 'kionga' => '🇹🇿', 'lourenco_marques' => '🇲🇿',
    'portuguese_india' => '🇮🇳', 'macau' => '🇲🇴', 'portuguese_timor' => '🇹🇱',
    'timor_leste' => '🇹🇱', 'st_thomas_prince' => '🇸🇹', 'portuguese_congo' => '🇦🇴',
    'portuguese_africa' => '🇵🇹',
];

function territoryFlag(string $code): string
{
    $key = preg_replace('/^stampvault_/', '', $code) ?? $code;
    return TERRITORY_FLAGS[$key] ?? '🏳️';
}

function fetchCatalogueTree(PDO $pdo): array
{
    $statement = $pdo->query("SELECT t.id AS territory_id, t.code AS territory_code, t.canonical_name,
                                     i.id AS issue_id, i.title, i.title_pt, i.issue_year,
                                     COUNT(DISTINCT s.id) AS stamp_count,
                                     COUNT(DISTINCT CASE WHEN ce.id IS NOT NULL THEN s.id END) AS owned_count
                              FROM territory t
                              INNER JOIN issue_territory it ON it.territory_id = t.id
                              INNER JOIN issue i ON i.id = it.issue_id
                              LEFT JOIN stamp s ON s.issue_id = i.id
                              LEFT JOIN collection_entry ce ON ce.stamp_id = s.id AND ce.entry_status = 'owned'
                              GROUP BY t.id, t.code, t.canonical_name, i.id, i.title, i.title_pt, i.issue_year
                              ORDER BY t.canonical_name, i.issue_year DESC, i.title");
    $countries = [];
    while ($row = $statement->fetch()) {
        $name = (string) $row['canonical_name'];
        $countryKey = mb_strtolower($name, 'UTF-8');
        if (!isset($countries[$countryKey])) {
            $countries[$countryKey] = [
                'key' => $countryKey,
                'name' => $name,
                'flag' => territoryFlag((string) $row['territory_code']),
                'territory_ids' => [],
                'owned_count' => 0,
                'stamp_count' => 0,
                'years' => [],
                '_issues' => [],
            ];
        }
        $country =& $countries[$countryKey];
        $territoryId = (int) $row['territory_id'];
        if (!in_array($territoryId, $country['territory_ids'], true)) $country['territory_ids'][] = $territoryId;
        $issueId = (int) $row['issue_id'];
        $yearKey = $row['issue_year'] === null ? 'unknown' : (string) (int) $row['issue_year'];
        if (!isset($country['_issues'][$issueId])) {
            $issue = [
                'id' => $issueId,
                'title' => (string) $row['title'],
                'title_pt' => $row['title_pt'] !== null ? (string) $row['title_pt'] : null,
                'year' => $row['issue_year'] === null ? null : (int) $row['issue_year'],
                'stamp_count' => (int) $row['stamp_count'],
                'owned_count' => (int) $row['owned_count'],
            ];
            $country['_issues'][$issueId] = $issue;
            if (!isset($country['years'][$yearKey])) $country['years'][$yearKey] = ['year' => $issue['year'], 'stamp_count' => 0, 'owned_count' => 0, 'issue_count' => 0];
            $country['years'][$yearKey]['stamp_count'] += $issue['stamp_count'];
            $country['years'][$yearKey]['owned_count'] += $issue['owned_count'];
            $country['years'][$yearKey]['issue_count']++;
            $country['stamp_count'] += $issue['stamp_count'];
            $country['owned_count'] += $issue['owned_count'];
        }
        unset($country);
    }
    foreach ($countries as &$country) {
        $country['territory_ids'] = array_values($country['territory_ids']);
        $country['years'] = array_values($country['years']);
        usort($country['years'], static fn (array $a, array $b): int => ($a['year'] ?? PHP_INT_MAX) <=> ($b['year'] ?? PHP_INT_MAX));
        unset($country['_issues']);
    }
    unset($country);
    return array_values($countries);
}

function handleBrowseRoute(PDO $pdo, string $method, string $path): bool
{
    if ($method === 'GET' && $path === '/api/v1/catalogue/tree') {
        respond(['data' => fetchCatalogueTree($pdo)]);
    }

    if ($method === 'GET' && $path === '/api/v1/catalogue/stamps') {
        $ids = array_values(array_unique(array_filter(array_map('intval', explode(',', (string) ($_GET['territory_ids'] ?? $_GET['territory_id'] ?? ''))), static fn (int $id): bool => $id > 0)));
        $year = filter_var($_GET['year'] ?? null, FILTER_VALIDATE_INT);
        if ($ids === [] || $year === false || $year === null) throw new InvalidArgumentException('Seleccione um território e um ano para consultar os selos.');
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(250, max(1, (int) ($_GET['per_page'] ?? 100)));
        $query = trim((string) ($_GET['q'] ?? ''));
        $where = 'i.issue_year = ? AND it.territory_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
        $params = [$year, ...$ids];
        if ($query !== '') {
            $where .= ' AND (i.title LIKE ? OR i.title_pt LIKE ? OR s.catalogue_name LIKE ? OR s.catalogue_name_pt LIKE ? OR s.face_text LIKE ?)';
            array_push($params, '%' . $query . '%', '%' . $query . '%', '%' . $query . '%', '%' . $query . '%', '%' . $query . '%');
        }
        $from = " FROM stamp s INNER JOIN issue i ON i.id = s.issue_id
                  INNER JOIN issue_territory it ON it.issue_id = i.id
                  WHERE {$where}";
        $count = $pdo->prepare('SELECT COUNT(DISTINCT s.id)' . $from);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $sql = "SELECT s.id, s.issue_id, s.sequence_no, s.catalogue_name, s.catalogue_name_pt, s.denomination, s.currency_text,
                       s.face_text, s.perforation, s.width_mm, s.height_mm, s.quantity_issued,
                       (SELECT scr.catalogue_number FROM stamp_catalog_reference scr
                        INNER JOIN catalog_reference cr ON cr.id = scr.catalog_reference_id
                        WHERE scr.stamp_id = s.id AND cr.name = 'Afinsa' ORDER BY scr.id LIMIT 1) AS afinsa_number,
                       i.title AS issue_title, i.title_pt AS issue_title_pt, i.issue_year,
                       COALESCE((SELECT SUM(ce.quantity) FROM collection_entry ce WHERE ce.stamp_id = s.id AND ce.entry_status = 'owned'), 0) AS owned_quantity,
                       (SELECT GROUP_CONCAT(DISTINCT ce.item_condition ORDER BY ce.item_condition SEPARATOR ', ')
                        FROM collection_entry ce WHERE ce.stamp_id = s.id AND ce.entry_status = 'owned' AND ce.item_condition IS NOT NULL) AS owned_condition,
                       (SELECT im.id FROM image im WHERE im.stamp_id = s.id AND im.image_role = 'thumbnail' ORDER BY im.id LIMIT 1) AS image_id,
                       (SELECT im.id FROM image im WHERE im.stamp_id = s.id ORDER BY CASE im.image_role WHEN 'thumbnail' THEN 0 ELSE 1 END, im.id LIMIT 1) AS any_image_id" . $from . "
                GROUP BY s.id, i.id
                ORDER BY i.title, s.sequence_no
                LIMIT {$perPage} OFFSET " . (($page - 1) * $perPage);
        $statement = $pdo->prepare($sql);
        $statement->execute($params);
        $rows = $statement->fetchAll();
        foreach ($rows as &$row) {
            foreach (['id', 'issue_id', 'sequence_no', 'issue_year', 'quantity_issued', 'owned_quantity'] as $field) {
                if ($row[$field] !== null) $row[$field] = (int) $row[$field];
            }
            $imageId = (int) ($row['image_id'] ?? $row['any_image_id'] ?? 0);
            $row['image_url'] = $imageId > 0 ? appUrl('/api/v1/images/' . $imageId) : null;
            unset($row['image_id'], $row['any_image_id']);
        }
        unset($row);
        respond(['data' => $rows, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total]]);
    }

    if ($method === 'GET' && preg_match('#^/api/v1/images/(\d+)$#', $path, $matches)) {
        $statement = $pdo->prepare('SELECT storage_path, rights_status FROM image WHERE id = ?');
        $statement->execute([(int) $matches[1]]);
        $image = $statement->fetch();
        if ($image === false || $image['rights_status'] === 'restricted') respond(['error' => ['code' => 'not_found', 'message' => 'Imagem não disponível.']], 404);
        $projectRoot = realpath(dirname(__DIR__, 2));
        $imagePath = realpath($projectRoot . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, (string) $image['storage_path']));
        if ($projectRoot === false || $imagePath === false || !str_starts_with($imagePath, $projectRoot . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR)) {
            respond(['error' => ['code' => 'not_found', 'message' => 'Ficheiro de imagem não encontrado.']], 404);
        }
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($imagePath) ?: 'application/octet-stream';
        if (!str_starts_with($mime, 'image/')) respond(['error' => ['code' => 'not_found', 'message' => 'Ficheiro inválido.']], 404);
        header('Content-Type: ' . $mime);
        header('Cache-Control: private, max-age=86400');
        header('X-Content-Type-Options: nosniff');
        readfile($imagePath);
        exit;
    }

    return false;
}
