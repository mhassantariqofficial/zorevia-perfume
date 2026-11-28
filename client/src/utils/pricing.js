export const DELIVERY_CHARGE = 250;
export const FREE_DELIVERY_ABOVE = 10000;

export const estimateDelivery = (itemsTotal) =>
  itemsTotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_CHARGE;