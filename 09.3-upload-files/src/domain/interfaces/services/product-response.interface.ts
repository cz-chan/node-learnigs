export interface ProductResponse {
	name: string;
	isAvailable: boolean;
	price: number;
	description: string | null;
	user: string | null;
	category: string | null;
}
