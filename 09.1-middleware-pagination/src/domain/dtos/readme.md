# Qué es esto

Los DTOs (Data Transfer Objects) son objetos con una estructura determinada que sirven para validar la información de las consultas.

Vas a necesitar un DTO por cada endpoint que **necesite recibir información**, para validar dicha información.

## DTO vs Entity

- **DTO**: lo que _entra_. Valida el body/query antes de llegar al caso de uso.
- **Entity**: lo que _sale_. Objeto propio, no atado a Mongoose.

## Patrón

Constructor `private` y un `static create()` que devuelve una tupla `[error?, dto?]`:

```ts
const [error, dto] = RegisterUserDto.create(req.body);
if (error) return res.status(400).json({ error });
```

Así el DTO nunca existe en estado inválido. Ojo: aquí NO se lanza `CustomError` (a diferencia de `UserEntity.fromObj`), se devuelve el error para que el controller decida.

## Nombres

`register-user.dto.ts`, `login-user.dto.ts`. Si crecen, agrupar por dominio: `auth/`, `products/`.
