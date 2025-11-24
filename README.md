# Life Style - Instalação e uso (dev)
## Requisitos
- PHP 7.4+ com extensão mysqli e fileinfo
- MySQL / MariaDB- Servidor web (Apache/Nginx) ou PHP built-in
## Passos
1. Clone o projeto na pasta do servidor.
2. Crie o banco e tabelas: `mysql -u root -p < db/schema.sql` (ou importe via
phpMyAdmin).
3. Ajuste credenciais em `api/db.php`.
4. Garanta permissão de escrita em `api/uploads/` (ex: `chmod 755 api/
uploads`).
5. Para desenvolvimento, execute `php -S localhost:8000` na raiz do projeto e
abra `http://localhost:8000`.
## Endpoints (API)
- `api/api.php?action=get_items` (GET)
- `api/api.php` (POST) com `action=add_item` (fields + file)
- `api/api.php` (POST) com `action=delete_item` (id)
- `api/api.php?action=get_looks` (GET)
- `api/api.php` (POST) com `action=save_look` (name, top, bottom, outer,
shoes)
- `api/api.php` (POST) com `action=toggle_favorite` (id)
## Notas de Segurança (Produção)
- Use usuário do banco com senha forte e permissões mínimas.
- Mova credenciais para variáveis de ambiente (.env) e não deixe em código.
- Use HTTPS.
- Ajuste `upload_max_filesize` e `post_max_size` no php.ini conforme
necessário.
- Considere camada de autenticação para cada usuário.