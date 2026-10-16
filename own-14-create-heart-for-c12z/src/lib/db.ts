// si alguna vez esto no va, puede ser porque no hemos hecho astro sync para que lea las env y genere tipos
import { neon } from "@neondatabase/serverless";
import { DATABASE_URL } from "astro:env/server";

export const sql = neon(DATABASE_URL);

/*
crea el cliente de neon una sola vez: node ejecuta el módulo la primera vez que
se importa y el resto de imports reciben el mismo `sql`.

centraliza la conexión (url y configuración del cliente), pero no es un adapter:
quien escriba sql`…` depende de la api de neon. por eso solo debe importarlo el
adapter de likes; los endpoints nunca importan este archivo.
*/
