/* à quel musicien revient une note */
export const partOf=e=>e.drum?'Batterie':['Basse','Guitare','Cordes'].includes(e.who)?e.who:e.prog>=32&&e.prog<40?'Basse':e.prog>=24&&e.prog<32?'Guitare':e.prog>=40&&e.prog<56?'Cordes':null;
