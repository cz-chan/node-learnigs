import { CreateTable } from "../../../src/domain/useCases/create-table.useCase.ts";

// custom const for all tests
const tableIntroRowsPlusNumberZeroInTable = 5;

describe("test on create table use case", () => {
	it("should create table with default values", () => {
		const createTable = new CreateTable();

		// variables
		const baseTableTest = 3;
		const limitTableTest = 10; // si no pongo esto debería ser 10 por defecto pero es para visualizar
		// const tableIntroRowsPlusNumberZeroInTable = 5;

		const table = createTable.execute({
			baseTable: baseTableTest,
			limitTable: limitTableTest,
		});
		const rows = table.split("\n").length;

		expect(createTable).toBeInstanceOf(CreateTable);
		expect(rows).toBe(limitTableTest + tableIntroRowsPlusNumberZeroInTable);
	});

	it("should create table with custom values", () => {
		const createTable = new CreateTable();
		const options = {
			baseTable: 12,
			limitTable: 20,
		};
		const randomNum = 7;
		const randomRow = `${options.limitTable - randomNum} X ${options.baseTable} = ${options.baseTable * (options.limitTable - randomNum)}`;

		const table = createTable.execute(options);
		const rows = table.split("\n");

		expect(rows.length).toBe(
			options.limitTable + tableIntroRowsPlusNumberZeroInTable,
		);

		const startNum =
			tableIntroRowsPlusNumberZeroInTable +
			(options.limitTable - randomNum - 1);

		// console.log(rows[startNum]);

		expect(rows.slice(startNum, startNum + 1)).toContain(randomRow);
	});

	it("should be create a description", () => {
		const customDesc = "this is a custom table description";
		const createTable = new CreateTable();
		const table = createTable.execute({
			baseTable: 10,
			descriptionTable: customDesc,
		});

		expect(table).toContain(customDesc);
	});
});
