export const findHeroByID = (
	heroes: { id: number; name: string; owner: string }[],
	id: number,
) => {
	return heroes.find((hero) => hero.id === id);
};
