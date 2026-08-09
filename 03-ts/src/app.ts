import { heroes } from "./data/heroes.ts";
import { findHeroByID } from "./services/hero.service.ts";

const hero = findHeroByID(heroes, 2);
console.log(hero?.name ?? "No hero found");
