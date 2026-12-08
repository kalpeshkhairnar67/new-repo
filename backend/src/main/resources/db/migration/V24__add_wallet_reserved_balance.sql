ALTER TABLE wallets
ADD COLUMN reserved_balance DECIMAL(19,2) NOT NULL DEFAULT 0.00
AFTER balance;

ALTER TABLE wallets
ADD CONSTRAINT chk_wallet_reserved_balance
CHECK (
    reserved_balance >= 0
    AND reserved_balance <= balance
); 