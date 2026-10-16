/*
  creo un único archivo porque algunos métodos devuelven los mismos datos

  estos validadores van a ser de zod y no entities porque es aumentar la 
  complejidad de manera innecesaria

  los métodos que recibe la petición y devuelve son:
┌────────────────┬───────────────────┬───────────────────────┬────────────────────────────────────────┐
│     Método     │      Recibe       │       Devuelve        │                Endpoint                │
├────────────────┼───────────────────┼───────────────────────┼────────────────────────────────────────┤
│ getStatus      │ ContentLikeDTO    │ { count, liked }      │ GET :path                              │
├────────────────┼───────────────────┼───────────────────────┼────────────────────────────────────────┤
│ addLike        │ ContentLikeDTO    │ { created, count,     │ PUT, donde created decide entre 201 y  │
│                │                   │ liked }               │ 200 (docs l.252)                       │
├────────────────┼───────────────────┼───────────────────────┼────────────────────────────────────────┤
│ removeLike     │ ContentLikeDTO    │ { count, liked }      │ DELETE                                 │
├────────────────┼───────────────────┼───────────────────────┼────────────────────────────────────────┤
│ countByPaths   │ LikesByPathsDTO   │ Record<string,        │ GET ?paths=                            │
│                │                   │ number>               │                                        │
├────────────────┼───────────────────┼───────────────────────┼────────────────────────────────────────┤
│ countBySection │ LikesBySectionDTO │ Record<string,        │ GET ?section=                          │
│                │                   │ number>               │                                        │
└────────────────┴───────────────────┴───────────────────────┴────────────────────────────────────────┘
*/

import { z } from "astro/zod";

// esquema válido para: removeLike, getStatus
export const likeStatusSchema = z.object({
	count: z.number(),
	liked: z.boolean(),
});

// esquema para addLike, solo tiene un extend de likeStatusSchema con created
export const addLikeSchema = likeStatusSchema.extend({
	created: z.boolean(),
	// tiene que ser created por culpa de la query de "RETURNING" -> devuelve 1 fila → created: true → 201
	// y aunque en la db haya una columna liked_at que se queda en la db y solo sirve para posibles
	// estadísdicas anónimas de cuando hubo un pico o no pero NO sale de la API
});

// esquemas para los GETs de paths y section
//es un record porque devuelve algo como: { "biblioteca/the-mom-test": 2, "notas/the-mom-test": 1 }
// para el caso del paths y  { "biblioteca/the-mom-test": 2, "biblioteca/the-cold-start-problem": 9 }
// para el caso de section
export const likesCountSchema = z.record(z.string(), z.number());

export type LikeStatusSchema = z.infer<typeof likeStatusSchema>;
export type AddLikeSchema = z.infer<typeof addLikeSchema>;
export type LikesCountSchema = z.infer<typeof likesCountSchema>;
