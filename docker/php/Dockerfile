# Imagem da API PHP para execução local (servidor embutido do PHP, como no arranque com XAMPP).
FROM php:8.5-cli

RUN docker-php-ext-install pdo_mysql

COPY php.ini /usr/local/etc/php/conf.d/stamps-collection.ini

WORKDIR /app
EXPOSE 8000

CMD ["php", "-S", "0.0.0.0:8000", "-t", "backend/public", "backend/public/router.php"]
