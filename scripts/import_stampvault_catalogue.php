<?php
declare(strict_types=1);

require dirname(__DIR__) . '/backend/src/Database.php';

const TERRITORY_NAMES = [
    'portugal' => 'Portugal', 'azores' => 'Açores', 'madeira' => 'Madeira',
    'angra' => 'Angra', 'horta' => 'Horta', 'ponta_delgada' => 'Ponta Delgada', 'funchal' => 'Funchal',
    'angola' => 'Angola', 'cape_verde' => 'Cabo Verde', 'guinea_independent' => 'Guiné',
    'guinea_bissau' => 'Guiné-Bissau', 'portuguese_guinea' => 'Guiné-Bissau', 'mozambique' => 'Moçambique',
    'mozambique_company' => 'Companhia de Moçambique', 'nyassa' => 'Companhia do Niassa',
    'inhambane' => 'Inhambane', 'quelimane' => 'Quelimane', 'tete' => 'Tete', 'zambezia' => 'Zambézia',
    'kionga' => 'Kionga', 'lourenco_marques' => 'Lourenço Marques', 'portuguese_india' => 'Índia Portuguesa',
    'macau' => 'Macau', 'portuguese_timor' => 'Timor-Leste', 'timor_leste' => 'Timor-Leste',
    'st_thomas_prince' => 'São Tomé e Príncipe', 'portuguese_congo' => 'Cabinda / Congo Português',
    'portuguese_africa' => 'África Portuguesa (emissões gerais)',
];

const BASE_ADMIN_NAMES = [
    'portugal' => 'Portugal', 'azores' => 'Açores', 'madeira' => 'Madeira', 'angra' => 'Angra',
    'horta' => 'Horta', 'ponta_delgada' => 'Ponta Delgada', 'funchal' => 'Funchal', 'angola' => 'Angola',
    'cape_verde' => 'Cabo Verde (administração portuguesa)', 'guinea_independent' => 'Guiné (administração postal indicada pela fonte)',
    'guinea_bissau' => 'Guiné-Bissau', 'portuguese_guinea' => 'Guiné Portuguesa',
    'mozambique' => 'Moçambique (administração portuguesa)', 'mozambique_company' => 'Companhia de Moçambique',
    'nyassa' => 'Companhia do Niassa', 'inhambane' => 'Inhambane', 'quelimane' => 'Quelimane', 'tete' => 'Tete',
    'zambezia' => 'Zambézia', 'kionga' => 'Kionga', 'lourenco_marques' => 'Lourenço Marques',
    'portuguese_india' => 'Índia Portuguesa', 'macau' => 'Macau (administração portuguesa)',
    'portuguese_timor' => 'Timor Português', 'timor_leste' => 'Timor-Leste',
    'st_thomas_prince' => 'São Tomé e Príncipe (administração portuguesa)',
    'portuguese_congo' => 'Congo Português', 'portuguese_africa' => 'Emissões Gerais das Colónias Portuguesas',
];

const TRANSITIONS = [
    'angola' => [1975, '1975-11-11', 'Angola (administração independente)'],
    'cape_verde' => [1975, '1975-07-05', 'Cabo Verde (administração independente)'],
    'portuguese_guinea' => [1973, '1973-09-24', 'Guiné-Bissau (transição; rever)'],
    'mozambique' => [1975, '1975-06-25', 'Moçambique (administração independente)'],
    'portuguese_india' => [1961, '1961-12-19', 'Índia (administração postal indiana)'],
    'macau' => [1999, '1999-12-20', 'Macau (administração da RPC)'],
    'portuguese_timor' => [1975, '1975-11-28', 'Timor (transição histórica; rever)'],
    'st_thomas_prince' => [1975, '1975-07-12', 'São Tomé e Príncipe (administração independente)'],
];

function repairText(?string $text): ?string
{
    if ($text === null || !preg_match('/(?:Ã.|Â.|â€|ðŸ)/u', $text)) return $text;
    $converted = @iconv('UTF-8', 'ISO-8859-1', $text);
    if ($converted === false) return $text;
    return preg_match('//u', $converted) === 1 && $converted !== '' ? $converted : $text;
}

function issueDate(array $fields): ?string
{
    $date = (string) ($fields['date'] ?? '');
    $year = (string) ($fields['year'] ?? '');
    return preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) && $date !== $year . '-01-01' ? $date : null;
}

function adminFor(string $key, array $fields): array
{
    $base = BASE_ADMIN_NAMES[$key] ?? ucfirst(str_replace('_', ' ', $key));
    if (!isset(TRANSITIONS[$key])) return [$key, $base, null, null];
    [$yearBoundary, $dateBoundary, $successor] = TRANSITIONS[$key];
    $year = (int) ($fields['year'] ?? 0);
    $date = issueDate($fields);
    if ($year > $yearBoundary || ($year === $yearBoundary && $date !== null && $date >= $dateBoundary)) {
        return [$key . '_successor', $successor, $yearBoundary, null];
    }
    if ($year === $yearBoundary && $date === null) {
        return [$key . '_transition_' . $year, $base . ' — ano de transição ' . $year . ' (por rever)', $year, $year];
    }
    return [$key . '_historic', $base, null, $yearBoundary];
}

function getId(PDO $pdo, string $table, string $code, string $name, ?int $start = null, ?int $end = null): int
{
    $select = $pdo->prepare("SELECT id FROM {$table} WHERE code = ?");
    $select->execute([$code]);
    $id = $select->fetchColumn();
    if ($id !== false) return (int) $id;
    if ($table === 'territory') {
        $insert = $pdo->prepare('INSERT INTO territory (code, canonical_name) VALUES (?, ?)');
        $insert->execute([$code, $name]);
    } else {
        $insert = $pdo->prepare('INSERT INTO postal_administration (code, name, start_year, end_year, notes) VALUES (?, ?, ?, ?, ?)');
        $insert->execute([$code, $name, $start, $end, 'Identificação baseada no território e na época indicados pela fonte; registos importados como rascunho.']);
    }
    return (int) $pdo->lastInsertId();
}

function numberOrNull(mixed $value): ?string
{
    if (!is_scalar($value)) return null;
    $value = trim((string) $value);
    return preg_match('/^\d+(?:[.,]\d{1,4})?$/', $value) ? str_replace(',', '.', $value) : null;
}

function dimensions(?string $text): array
{
    if ($text && preg_match('/(\d+(?:[.,]\d+)?)\s*[xX×]\s*(\d+(?:[.,]\d+)?)\s*mm/i', $text, $m)) {
        return [str_replace(',', '.', $m[1]), str_replace(',', '.', $m[2])];
    }
    return [null, null];
}

$root = dirname(__DIR__);
$groupsPath = $root . '/storage/import/stampvault/issue-groups.jsonl';
if (!is_file($groupsPath)) {
    fwrite(STDERR, "Falta issue-groups.jsonl. Execute primeiro: python scripts/prepare_stampvault_import.py\n");
    exit(2);
}
$pdo = Database::connection();
$pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);
$sourceTitle = 'StampVault — dados de catálogo filatélico';
$findSource = $pdo->prepare('SELECT id FROM data_source WHERE title = ? AND url = ? LIMIT 1');
$findSource->execute([$sourceTitle, 'https://github.com/StampVault/StampVault']);
$sourceId = $findSource->fetchColumn();
if ($sourceId === false) {
    $addSource = $pdo->prepare("INSERT INTO data_source (source_type, title, organisation, url, accessed_at, licence_name, licence_url, usage_notes) VALUES ('catalogue', ?, 'StampVault contributors', ?, NOW(), 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/', ?)");
    $addSource->execute([$sourceTitle, 'https://github.com/StampVault/StampVault', 'Atribuição: StampVault contributors. Dados e imagens capturados para uso local; registos pendentes de validação filatélica.']);
    $sourceId = (int) $pdo->lastInsertId();
} else $sourceId = (int) $sourceId;

// Referências ficam disponíveis para futura introdução manual/licenciada; não se inventam números.
foreach ([['Afinsa', 'Afinsa'], ['Scott', 'Scott Publishing']] as [$catalog, $publisher]) {
    $q = $pdo->prepare('SELECT id FROM catalog_reference WHERE name = ? LIMIT 1'); $q->execute([$catalog]);
    if ($q->fetchColumn() === false) { $q = $pdo->prepare('INSERT INTO catalog_reference (name, publisher) VALUES (?, ?)'); $q->execute([$catalog, $publisher]); }
}

$findIssue = $pdo->prepare('SELECT issue_id FROM issue_source WHERE source_id = ? AND source_locator = ? LIMIT 1');
$insertIssue = $pdo->prepare('INSERT INTO issue (postal_administration_id, title, issue_year, issue_date, historical_notes, record_status) VALUES (?, ?, ?, ?, ?, \'draft\')');
$insertIssueSource = $pdo->prepare('INSERT INTO issue_source (issue_id, source_id, fields_supported, source_locator, observed_value) VALUES (?, ?, ?, ?, ?)');
$insertLink = $pdo->prepare('INSERT IGNORE INTO issue_territory (issue_id, territory_id, relationship_notes) VALUES (?, ?, ?)');
$findStamp = $pdo->prepare('SELECT stamp_id FROM stamp_source WHERE source_id = ? AND source_locator = ? LIMIT 1');
$insertStamp = $pdo->prepare('INSERT INTO stamp (issue_id, sequence_no, catalogue_name, denomination, currency_text, face_text, perforation, width_mm, height_mm, technical_notes, record_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'draft\')');
$insertStampSource = $pdo->prepare('INSERT INTO stamp_source (stamp_id, source_id, fields_supported, source_locator, observed_value) VALUES (?, ?, ?, ?, ?)');
$insertImage = $pdo->prepare("INSERT IGNORE INTO image (stamp_id, source_id, storage_path, image_role, alt_text, sha256, rights_status, attribution, rights_notes) VALUES (?, ?, ?, 'full', ?, ?, 'licensed', ?, 'Licença declarada pela fonte: CC BY 4.0.')");

$groups = $stamps = $images = $skipped = 0;
$handle = fopen($groupsPath, 'rb');
if ($handle === false) throw new RuntimeException('Não foi possível abrir o ficheiro de grupos.');
while (($line = fgets($handle)) !== false) {
    $group = json_decode($line, true, 512, JSON_THROW_ON_ERROR);
    $rows = $group['records'] ?? [];
    if (!$rows) { $skipped++; continue; }
    $first = $rows[0]; $fields = $first['source_fields'] ?? [];
    $key = (string) $group['territory_key'];
    $territoryName = TERRITORY_NAMES[$key] ?? ucfirst(str_replace('_', ' ', $key));
    $territoryCode = 'stampvault_' . $key;
    $territoryId = getId($pdo, 'territory', $territoryCode, $territoryName);
    [$adminCode, $adminName, $adminStart, $adminEnd] = adminFor($key, $fields);
    $adminId = getId($pdo, 'postal_administration', 'stampvault_' . $adminCode, $adminName, $adminStart, $adminEnd);
    $date = issueDate($fields);
    $year = isset($fields['year']) && is_numeric($fields['year']) ? (int) $fields['year'] : null;
    $title = repairText(trim((string) ($fields['title'] ?? '')));
    if (!$title) { $skipped++; continue; }
    $locator = sprintf('StampVault/%s/%s/group/%s', $group['source_repository'], $group['source_path'], $group['source_group']);
    $findIssue->execute([$sourceId, $locator]);
    $issueId = $findIssue->fetchColumn();
    if ($issueId === false) {
        $insertIssue->execute([$adminId, mb_substr($title, 0, 240), $year, $date, null]);
        $issueId = (int) $pdo->lastInsertId();
        $insertIssueSource->execute([$issueId, $sourceId, 'title, year, date, administration, group membership', $locator, json_encode([
            'repository' => $group['source_repository'], 'source_path' => $group['source_path'],
            'territory_key' => $key, 'source_group' => $group['source_group'], 'stamp_count' => count($rows),
            'historical_status' => $first['historical_status'] ?? null,
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)]);
        $insertLink->execute([$issueId, $territoryId, 'Território identificado na pasta de origem; administração postal mantida em entidade separada.']);
        $groups++;
    } else $issueId = (int) $issueId;

    foreach ($rows as $index => $record) {
        $f = $record['source_fields'] ?? [];
        $external = (string) ($f['id'] ?? $index);
        $stampLocator = sprintf('StampVault/%s/%s/stamp/%s', $group['source_repository'], $group['source_path'], $external);
        $findStamp->execute([$sourceId, $stampLocator]);
        if ($findStamp->fetchColumn() !== false) { $skipped++; continue; }
        $name = repairText(trim((string) ($f['title'] ?? $title)));
        $denomination = numberOrNull($f['denomination'] ?? null);
        $currency = repairText(trim((string) ($f['currency'] ?? '')));
        $face = $denomination !== null
            ? $denomination
            : trim((string) ($f['denomination'] ?? ''));
        [$width, $height] = dimensions(isset($f['size']) ? repairText((string) $f['size']) : null);
        $perforation = repairText(trim((string) ($f['perforation'] ?? '')));
        $description = repairText(trim((string) ($f['description'] ?? '')));
        $technical = $description !== '' ? $description : null;
        $insertStamp->execute([$issueId, $index + 1, mb_substr($name ?: $title, 0, 200), $denomination,
            $currency !== '' ? mb_substr($currency, 0, 100) : null, $face !== '' ? mb_substr($face, 0, 100) : null,
            $perforation !== '' ? mb_substr($perforation, 0, 100) : null, $width, $height, $technical]);
        $stampId = (int) $pdo->lastInsertId();
        $insertStampSource->execute([$stampId, $sourceId, 'source fields, image link, source identifier', $stampLocator,
            json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)]);
        $stamps++;

        $local = (string) ($record['image_local_path'] ?? '');
        if ($local !== '') {
            $relative = 'storage/import/stampvault/' . str_replace('\\', '/', $local);
            $absolute = $root . '/' . str_replace('/', DIRECTORY_SEPARATOR, $relative);
            if (is_file($absolute)) {
                $hash = (string) ($record['image_sha256'] ?? '');
                $insertImage->execute([$stampId, $sourceId, $relative, 'Imagem de ' . ($name ?: $title), $hash ?: null,
                    'StampVault contributors; https://github.com/StampVault/StampVault']);
                if ($insertImage->rowCount() > 0) $images++;
            }
        }
    }
    if (($groups % 500) === 0 && $groups > 0) fwrite(STDOUT, "Emissões processadas: {$groups}; selos: {$stamps}; imagens: {$images}\n");
}
fclose($handle);
echo json_encode(['issues_added' => $groups, 'stamps_added' => $stamps, 'images_linked' => $images, 'already_present_or_skipped' => $skipped], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . PHP_EOL;
