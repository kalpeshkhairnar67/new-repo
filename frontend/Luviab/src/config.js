// Replace with your real UPI ID before going live. The QR code on the payment step is built from it.
// (Super admin can also change it later from Super admin > Settings.)
export const UPI_ID = 'your-upi-id@bank'
export const PAYEE = 'LuviaB'
export const PRODUCT_IMAGE_BASE = `${window.location.origin}/uploads/products/`
// Fixed panel logins. Change the passwords before sharing the site.
// NOTE: this is a front-end demo only; real logins must be checked on a server with hashed passwords.
export const SUPER_ADMIN = {
  email: 'super@laviab.ae',
  password: 'Super@2026',
  name: 'Super Admin',
  role: 'super',
}
export const ADMINS = [
  {email: 'admin@laviab.ae', password: 'Admin@2026', name: 'Admin', role: 'admin'},
]
