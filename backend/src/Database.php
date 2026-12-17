<?php
declare(strict_types=1);

final class Database
{
    private static ?PDO $connection = null;

    public static function connection(): PDO
    {
        if (self::$connection instanceof PDO) {
            return self::$connection;
        }

        $database = self::environmentConfiguration() ?? self::fileConfiguration();
        foreach (['host', 'port', 'name', 'username', 'password'] as $key) {
            if (!array_key_exists($key, $database)) {
                throw new RuntimeException('Invalid local database configuration.');
            }
        }

        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            $database['host'],
            (int) $database['port'],
            $database['name'],
        );

        self::$connection = new PDO($dsn, $database['username'], $database['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);

        return self::$connection;
    }

    /**
     * Configuração por variáveis de ambiente (usada pelo Docker). Só é aplicada quando DB_HOST está definido.
     */
    private static function environmentConfiguration(): ?array
    {
        $host = getenv('DB_HOST');
        if (!is_string($host) || $host === '') {
            return null;
        }

        $value = static fn (string $name, string $default): string => is_string(getenv($name)) ? (string) getenv($name) : $default;

        return [
            'host' => $host,
            'port' => (int) $value('DB_PORT', '3306'),
            'name' => $value('DB_NAME', 'stamps_collection'),
            'username' => $value('DB_USER', 'root'),
            'password' => $value('DB_PASSWORD', ''),
        ];
    }

    private static function fileConfiguration(): array
    {
        $configPath = dirname(__DIR__) . '/config.local.php';
        if (!is_file($configPath)) {
            throw new RuntimeException('Missing local database configuration.');
        }

        $config = require $configPath;

        return $config['database'] ?? [];
    }
}
