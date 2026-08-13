# Notas de testing con Jest

## `jest.fn()` vs `jest.spyOn()`

Ambos crean **mock functions** (misma API: `toHaveBeenCalled`, `mock.calls`, `mockReturnValue`, etc.).
La diferencia está en **de dónde sale la función**.

|                            | `jest.fn()`                        | `jest.spyOn(obj, 'metodo')`                                               |
| -------------------------- | ---------------------------------- | ------------------------------------------------------------------------- |
| Necesita algo previo       | No, la crea de cero                | Sí, requiere objeto + método existente                                    |
| Comportamiento por defecto | Devuelve `undefined`, no hace nada | **Llama al original** y además lo observa                                 |
| Restaurar                  | No aplica (no reemplaza nada)      | `spy.mockRestore()` devuelve el método original                           |
| Uso típico                 | Callbacks, dependencias inyectadas | Métodos de clases, módulos o globales (`console.log`, `fs.writeFileSync`) |

---

### `jest.fn()` — función nueva, vacía

No existe implementación previa: la inyectas tú donde haga falta.

```ts
it("should call the callback", () => {
	const cb = jest.fn();

	miFuncion(cb);

	expect(cb).toHaveBeenCalled();
	expect(cb).toHaveBeenCalledWith("valor");
});
```

Se le puede dar comportamiento:

```ts
const createMock = jest.fn().mockReturnValue("tabla generada");
const asyncMock = jest.fn().mockResolvedValue({ ok: true });
const implMock = jest.fn((a: number, b: number) => a + b);
```

---

### `jest.spyOn()` — envuelve algo que ya existe

Por defecto **no rompe nada**: el original se sigue ejecutando, el spy solo registra las llamadas.

```ts
it("should log the server message", () => {
	const logSpy = jest.spyOn(console, "log"); // sigue imprimiendo por consola

	ServerApp.run(initOptions);

	expect(logSpy).toHaveBeenCalledWith("Server running...");
	expect(logSpy).toHaveBeenCalledTimes(3);

	logSpy.mockRestore(); // devuelve el console.log original
});
```

Para **silenciar** o sustituir el original:

```ts
jest.spyOn(console, "log").mockImplementation(() => {});
jest.spyOn(fs, "writeFileSync").mockImplementation(() => {});
```

---

### Espiar métodos de una clase

Como los métodos de instancia viven en el `prototype`, se espía ahí
(ejemplo real en `test/presentation/server-app.test.ts`):

```ts
const createTableSpy = jest.spyOn(CreateTable.prototype, "execute");
const saveFileSpy = jest.spyOn(SaveFile.prototype, "execute");

ServerApp.run(initOptions);

expect(createTableSpy).toHaveBeenCalledTimes(1);
expect(createTableSpy).toHaveBeenCalledWith({
	baseTable: initOptions.baseTable,
	limitTable: initOptions.limitTable,
	descriptionTable: initOptions.descriptionTable,
});
```

> ⚠️ **El spy hay que crearlo ANTES de ejecutar el código que se quiere observar.**
> Si se declara después de `ServerApp.run(...)`, el método real ya se llamó y el spy
> registrará 0 llamadas.

---

### Combinar los dos

Un patrón muy habitual: usar `spyOn` para interceptar y `fn()` para dar el comportamiento falso.

```ts
const createMock = jest.fn().mockReturnValue("tabla mockeada");
const saveMock = jest.fn().mockReturnValue(true);

jest.spyOn(CreateTable.prototype, "execute").mockImplementation(createMock);
jest.spyOn(SaveFile.prototype, "execute").mockImplementation(saveMock);

ServerApp.run(initOptions);

expect(createMock).toHaveBeenCalledWith({
	baseTable: initOptions.baseTable,
	limitTable: initOptions.limitTable,
	descriptionTable: initOptions.descriptionTable,
});
expect(saveMock).toHaveBeenCalledWith({
	fileContent: "tabla mockeada",
	outputDir: initOptions.outputDir,
	encoding: initOptions.encoding,
	name: initOptions.name,
});
```

Esto convierte la prueba de **integración** (se ejecuta todo de verdad) en una prueba
**unitaria** (solo se comprueba que `ServerApp` orquesta bien sus dependencias).

---

### Limpieza entre tests

Los spies y mocks acumulan llamadas entre `it`s. Conviene resetear:

```ts
beforeEach(() => {
	jest.clearAllMocks(); // limpia mock.calls
	// jest.restoreAllMocks(); // además devuelve los originales de los spyOn
});
```

| Método          | Qué hace                                              |
| --------------- | ----------------------------------------------------- |
| `mockClear()`   | Borra el historial de llamadas                        |
| `mockReset()`   | Lo anterior + borra la implementación mockeada        |
| `mockRestore()` | Lo anterior + restaura el original (**solo `spyOn`**) |

---

**Resumen:** `jest.fn()` es una función falsa de cero; `jest.spyOn()` es una cámara puesta
sobre una función que ya existe — y que además puede reemplazarse con `mockImplementation()`.
