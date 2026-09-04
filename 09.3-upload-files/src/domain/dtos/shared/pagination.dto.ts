export class PaginationDTO {
	public readonly page: number;
	public readonly limit: number;

	private constructor(page: number, limit: number) {
		this.page = page;
		this.limit = limit;
	}

	static create(
		page: number = 1,
		limit: number = 10,
	): [string | undefined, undefined | PaginationDTO] {
		if (isNaN(page) || isNaN(limit))
			return ["Page and limit must be a numbers", undefined];

		if (page <= 0) return ["Page must be gratter than 0", undefined];

		if (limit <= 0) return ["Page must be gratter than 0", undefined];

		return [undefined, new PaginationDTO(page, limit)];
	}
}
