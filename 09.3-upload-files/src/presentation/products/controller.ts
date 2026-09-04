// este es como se manejan las rutas (products/routes.ts) es decir, qué se puede hacer en cada una

import type { Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { PaginationDTO } from "../../domain/dtos/shared/pagination.dto.ts";
import { CreateProductDTO } from "../../domain/dtos/products/create-products.dto.ts";
import type { ProductService } from "../services/product.service.ts";

export class ProductController {
	public readonly productService: ProductService;

	constructor(productService: ProductService) {
		this.productService = productService;
	}

	private handleError(error: unknown, resp: Response) {
		if (error instanceof CustomError) {
			return resp.status(error.statusCode).json({ error: error.message });
		}
	}

	// necesitas el arrow porque quieres que se mantenga el "this"
	createProduct = async (req: Request, resp: Response) => {
		// const [error, createProductDto] = CreateProductDTO.create(req.body);
		const [error, createProductDto] = CreateProductDTO.create({
			...req.body,
			// recoges el id del usuario del resp.locals (en express v5) ya que lo necesitas para crear el producto
			user: resp.locals.user.id,
		});

		if (!createProductDto) return resp.status(400).json({ error });

		try {
			const prod = await this.productService.createProduct(createProductDto);

			resp.status(201).json(prod);
		} catch (error) {
			this.handleError(error, resp);
		}
	};

	getProducts = async (req: Request, resp: Response) => {
		// paginación
		const { page = 1, limit = 10 } = req.query; // los establezco/creo en la query

		const [error, paginationDto] = PaginationDTO.create(+page, +limit);
		if (!paginationDto) return resp.status(400).json({ error });

		try {
			const prod = await this.productService.getProducts(paginationDto);

			resp.status(201).json(prod);
		} catch (error) {
			this.handleError(error, resp);
		}
	};
}
