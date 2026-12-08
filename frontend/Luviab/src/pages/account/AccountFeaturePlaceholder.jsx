import { Btn, Card } from '../../components/ui'

export function AccountFeaturePlaceholder({ title, description }) {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{title}</h1>
      <p className="mb-5 text-sm text-gray-500">{description}</p>
      <Card className="p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-pink-50 text-xl text-primary">
          ✧
        </div>
        <h2 className="text-lg font-semibold text-gray-900">
          {title} — Coming Soon
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
          We&apos;re putting the finishing touches on this section. Check back soon!
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Btn to="/account">Back to My Profile</Btn>
          <Btn to="/products" variant="outline">
            Explore Products
          </Btn>
        </div>
      </Card>
    </div>
  )
}
