/*
  # Create Cards Table

  1. New Tables
    - `cards`
      - `id` (uuid, primary key) - Unique identifier for each card
      - `user_id` (uuid) - Reference to auth.users
      - `card_number` (text) - Encrypted card number
      - `cardholder_name` (text) - Name on the card
      - `expiry_date` (text) - Card expiry date (MM/YY format)
      - `cvv` (text) - Card CVV (encrypted, should be handled carefully)
      - `card_type` (text) - Type of card (Visa, Mastercard, etc.)
      - `created_at` (timestamptz) - When the card was added
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on `cards` table
    - Add policy for users to read only their own cards
    - Add policy for users to insert their own cards
    - Add policy for users to update their own cards
    - Add policy for users to delete their own cards

  3. Important Notes
    - Card details are sensitive data and should be encrypted at application level
    - This schema stores card details for demonstration purposes
    - In production, consider using payment processors like Stripe instead of storing raw card data
*/

CREATE TABLE IF NOT EXISTS cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  card_number text NOT NULL,
  cardholder_name text NOT NULL,
  expiry_date text NOT NULL,
  cvv text NOT NULL,
  card_type text DEFAULT 'Unknown',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view only their own cards
CREATE POLICY "Users can view own cards"
  ON cards
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own cards
CREATE POLICY "Users can insert own cards"
  ON cards
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own cards
CREATE POLICY "Users can update own cards"
  ON cards
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own cards
CREATE POLICY "Users can delete own cards"
  ON cards
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS cards_user_id_idx ON cards(user_id);