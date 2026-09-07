import {
	FOLDER_SAVE_UPLOADED_FILES,
	VALID_EXTENSIONS,
	VALID_TYPES,
	type ValidExtensions,
	type ValidTypes,
} from "../../config/file-upload/file-upload.constants.ts";
import type { Storage } from "../../config/storage/storage.interface.ts";
import { IsValidUUID } from "../../config/validators/uuid/uuid.validator.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import type { ImagePathOptions } from "../../domain/interfaces/services/image.interface.ts";

/*
  este archivo quizá sea innecesario por la poca cantidad de código que tiene
  pero es el patron que estoy siguiendo: controller -> service -> adapter
*/

export class ImageService {
	// necesito el storage para coger el exists
	private readonly storage: Storage;

	constructor(storage: Storage) {
		this.storage = storage;
	}

	public async getImagePath(options: ImagePathOptions): Promise<string> {
		const { type, id } = options;

		// desestructuro el id (debería ser {uuid}.{extension})
		const splitID = id.split("."); // se convierte en array
		const [imageID = "", imageExt = ""] = splitID;
		// const imageID = id.split(".").at(0) ?? "";
		// const imageExt = id.split(".").at(1) ?? "";

		/* 
      pasos dentro de esta función:
      1. validar que el type sea de tipo VALID_TIPES
      2. validar el id que a su vez está constituido por:
        2.1: uuid: tendría que validar contra isValidUUID ([0]) de uuid.validator
        2.2: si la extensión es válida, de tipo VALID_EXTENSION ([1])
      3. resolver y comprobar con resolveLocation del storage
    */

		if (!VALID_TYPES.includes(type as ValidTypes))
			throw CustomError.badRequest(
				`The type "${type}" is not valid. Must be: ${VALID_TYPES.join(", ")}`,
			);

		// solo espero 2 elementos {uuid} y {ext}
		if (splitID.length !== 2) throw CustomError.badRequest("Invalid image");

		if (!IsValidUUID.isValid(imageID))
			throw CustomError.badRequest("Invalid image id");

		if (!VALID_EXTENSIONS.includes(imageExt as ValidExtensions))
			throw CustomError.badRequest(
				`The extension "${imageExt}" is not valid. Must be: ${VALID_EXTENSIONS.join(", ")}`,
			);

		const imagePathName = this.storage.resolveLocation(
			FOLDER_SAVE_UPLOADED_FILES,
			type,
			id,
		);

		// si el path no existe, errror. si existe devuelvo el propio path
		if (!(await this.storage.exists(imagePathName)))
			throw CustomError.notFound("Image or directory not found");

		return imagePathName;
	}
}
