export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface CashTransaction {
  id: string;
  date: string;
  category: string;
  description: string;
  debit: number;
  credit: number;
}

export interface SpecialTransaction {
  id: string;
  description: string;
  amount: number;
  paymentMethod: string;
  category: string;
}

export interface ItemSold {
  id: string;
  name: string;
  price: number;
  qtySold: number;
  qtyRemaining: number;
}
