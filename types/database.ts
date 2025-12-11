export interface Card {
  id: string;
  user_id: string;
  card_number: string;
  cardholder_name: string;
  expiry_date: string;
  cvv: string;
  card_type: string;
  created_at: string;
  updated_at: string;
}

export interface CardInsert {
  card_number: string;
  cardholder_name: string;
  expiry_date: string;
  cvv: string;
  card_type: string;
  user_id?: string;
}
