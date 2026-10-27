-- ojo. en postegres las comillas deben ser SIMPLES
-- ojo 2: los paths deben ser "biblioteca/the-mom-test" y no urls completas "https://c12z.io/biblioteca/the-mom-test"
-- query para dar likes -> PUT (útil para cuando un usuario da un like y pinte en la db una row)
INSERT INTO
    likes (visitor_id, path)
VALUES (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'biblioteca/the-mom-test'
    ) ON CONFLICT DO NOTHING RETURNING visitor_id;

-- query para obtener TODOS los likes dependiendo de un id (the-mom-test) -> GET (da 1 en el test)
--! útil para obtener todos los likes de un contenido en conreto
SELECT COUNT(*)
FROM likes
WHERE
    path = 'biblioteca/the-mom-test';

-- query para saber si X visitor ha dado like a Y path -> GET (neon devuelve "t" o "f")
--! útil para saer si el usuario a dado like a un contenido y pintar el corazón
SELECT EXISTS (
        SELECT 1
        FROM likes
        WHERE
            path = 'biblioteca/the-mom-test'
            AND visitor_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    );

-- query para borrar un like -> DELETE (no devuelve nada, se ha borrado)
-- ojo a esta query que como no pongas un WHERE borra toda la db :'(
DELETE FROM likes
WHERE
    path = 'biblioteca/the-mom-test'
    AND visitor_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

-- query para obtener todos los likes de varios paths a la vez -> GET (?paths=xxxxxxxx)
-- Regla del GROUP BY: toda columna del SELECT que no esté dentro de una función
-- como count() tiene que ir en el GROUP BY
--! Devuelve el total por path de todos los lectores, para la home
SELECT path, COUNT(*)
FROM likes
WHERE
    path IN (
        'biblioteca/the-mom-test',
        'biblioteca/the-cold-start-problem',
        'notas/como-aprender-programacion'
    )
GROUP BY
    path;

-- query para obtener los likes de una sección en concreto -> GET (?section=xxxxxxxx)
--! esto es útil para las páginas main que contienen los contenidos y obtener los likes
SELECT path, COUNT(*)
FROM likes
WHERE
    path LIKE 'biblioteca/%'
GROUP BY
    path;

-- ejecicios de claude para insertar más usuarios
INSERT INTO
    likes (visitor_id, path)
VALUES (
        'bbbbbbbb-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'biblioteca/the-mom-test'
    ),
    (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'biblioteca/the-cold-start-problem'
    ) ON CONFLICT DO NOTHING RETURNING visitor_id,
    path;

-- inserto un path con mismo id en distinto path para ejecutar comandos y ver posibles conflictos
INSERT INTO
    likes (visitor_id, path)
VALUES (
        'bbbbbbbb-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'notas/the-mom-test'
    ) ON CONFLICT DO NOTHING RETURNING visitor_id,
    path

-- esta inserción debe dar error: ERROR: invalid input syntax for type uuid: "hola" (SQLSTATE 22P02)
--! si alguien manda Cookie: visitor=hola y lo pasas tal cual a la query, ese error será un 500
INSERT INTO
    likes (visitor_id, path)
VALUES (
        'hola',
        'biblioteca/the-mom-test'
    );

--! https://www.postgresql.org/docs/current/runtime-config-query.html
--este SET le dice al planificador de Postgres que evite leer la tabla entera si tiene otra opción
SET enable_seqscan = off;

EXPLAIN
SELECT COUNT(*)
FROM likes
WHERE
    path = 'biblioteca/the-mom-test';

-- al poner WHERE path LIKE 'biblioteca/%' -> lo que hace postgres:
-- path >= 'biblioteca/' AND path < 'biblioteca0'
-- esto permite que solo busque paths concretos y no consuma recursos innecesarios
EXPLAIN
SELECT path, COUNT(*)
FROM likes
WHERE
    path LIKE 'biblioteca/%'
GROUP BY
    path;

-- la salida de estas queries:
-- GroupAggregate  (cost=12.73..12.82 rows=5 width=40)
--   Group Key: path
--   ->  Sort  (cost=12.73..12.74 rows=5 width=32)
--         Sort Key: path
--         ->  Bitmap Heap Scan on likes  (cost=4.20..12.67 rows=5 width=32)
--               Filter: (path ~~ 'biblioteca/%'::text)
--               ->  Bitmap Index Scan on likes_pkey  (cost=0.00..4.20 rows=5 width=0)
--                     Index Cond: ((path >= 'biblioteca/'::text) AND (path < 'biblioteca0'::text))

-- ! creo un nuevo rol y asigno permisos específicos para qiue solo pueda hacer SELECT, DELETE e INSERT
CREATE ROLE my_new_role_name
WITH
    LOGIN PASSWORD 'una password segura de mas de 20 digitos de número y letras y sin caracteres especiales porque se rompe';

GRANT
SELECT, DELETE,
INSERT
    ON tabla_que_necesites_o_tengas TO nombre_del_role_que_quieres_que_lo_tenga;