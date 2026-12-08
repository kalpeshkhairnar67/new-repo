
import React from 'react'
import { Card, Btn } from '../../../components/ui'

export function ProductKnowledgeSection({ f, setF, inp }) {
  // Product Features
  const updateFeature = (index, value) => {
    setF(current => ({
      ...current,
      features: current.features.map((feature, i) =>
        i === index
          ? { ...feature, featureText: value }
          : feature
      ),
    }))
  }

  const addFeature = () => {
    setF(current => {
      const features = current.features || []

      if (features.length >= 8) return current

      return {
        ...current,
        features: [
          ...features,
          {
            featureText: '',
            displayOrder: features.length,
          },
        ],
      }
    })
  }

  const removeFeature = index => {
    setF(current => ({
      ...current,
      features: (current.features || [])
        .filter((_, i) => i !== index)
        .map((feature, i) => ({
          ...feature,
          displayOrder: i,
        })),
    }))
  }

  // Product FAQs
  const updateFaq = (index, field, value) => {
    setF(current => ({
      ...current,
      productFaqs: current.productFaqs.map((faq, i) =>
        i === index ? { ...faq, [field]: value } : faq
      ),
    }))
  }

  const addFaq = () => {
    setF(current => ({
      ...current,
      productFaqs: [
        ...(current.productFaqs || []),
        { question: '', answer: '' },
      ],
    }))
  }

  const removeFaq = index => {
    setF(current => ({
      ...current,
      productFaqs: current.productFaqs.filter((_, i) => i !== index),
    }))
  }

  return (
    <div className="space-y-5">

      {/* Product Features */}
      <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="mb-1 text-base font-semibold text-gray-900">
          5. Key product features
        </div>

        <p className="mb-4 text-xs text-gray-500">
          Add the most important product benefits or selling points.
          Enter one feature per field. You can add up to 8 features.
        </p>

        <div className="space-y-3">
          {(f.features || []).map((feature, i) => (
            <div
              key={i}
              className="flex items-start gap-2"
            >
              <div className="flex-1">
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Feature {i + 1}
                </label>

                <input
                  className={inp}
                  placeholder="Example: Long-lasting matte finish"
                  maxLength={500}
                  value={feature.featureText || ''}
                  onChange={e =>
                    updateFeature(i, e.target.value)
                  }
                />
              </div>

              <button
                type="button"
                onClick={() => removeFeature(i)}
                className="mt-6 text-sm text-red-600 hover:text-red-700"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs text-gray-500">
            {(f.features || []).length} / 8 features
          </span>

          <Btn
            type="button"
            variant="s"
            disabled={(f.features || []).length >= 8}
            onClick={addFeature}
          >
            + Add feature
          </Btn>
        </div>
      </Card>

      {/* How to Use */}
      <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="mb-1 text-base font-semibold text-gray-900">
          6. How to use
        </div>

        <p className="mb-4 text-xs text-gray-500">
          Explain how customers should apply or use this product.
        </p>

        <textarea
          className={`${inp} min-h-28`}
          placeholder="Example: Apply 2-3 drops to clean, dry skin. Gently massage until absorbed."
          value={f.howToUse || ''}
          onChange={e =>
            setF(current => ({
              ...current,
              howToUse: e.target.value,
            }))
          }
        />
      </Card>

      {/* Precautions and Storage */}
      <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="mb-1 text-base font-semibold text-gray-900">
          7. Precautions & storage
        </div>

        <p className="mb-4 text-xs text-gray-500">
          Add relevant safety instructions and storage recommendations.
          These fields are optional.
        </p>

        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-gray-700">
              Precautions
            </label>

            <textarea
              className={`${inp} min-h-24`}
              placeholder="Example: Avoid direct contact with eyes. Discontinue use if irritation occurs."
              value={f.precautions || ''}
              onChange={e =>
                setF(current => ({
                  ...current,
                  precautions: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Storage instructions
            </label>

            <textarea
              className={`${inp} min-h-20`}
              placeholder="Example: Store in a cool, dry place away from direct sunlight."
              value={f.storageInstructions || ''}
              onChange={e =>
                setF(current => ({
                  ...current,
                  storageInstructions: e.target.value,
                }))
              }
            />
          </div>
        </div>
      </Card>

      {/* Product FAQs */}
      <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="mb-1 text-base font-semibold text-gray-900">
          8. Product FAQs
        </div>

        <p className="mb-4 text-xs text-gray-500">
          Add questions customers may have about this particular product.
          You can leave this section empty.
        </p>

        <div className="space-y-4">
          {(f.productFaqs || []).map((faq, i) => (
            <div
              key={i}
              className="rounded-xl border border-gray-200 bg-gray-50 p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-700">
                  Question {i + 1}
                </span>

                <button
                  type="button"
                  onClick={() => removeFaq(i)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-600">
                    Question
                  </label>

                  <input
                    className={inp}
                    placeholder="Example: Can I use this product daily?"
                    value={faq.question || ''}
                    onChange={e =>
                      updateFaq(i, 'question', e.target.value)
                    }
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-600">
                    Answer
                  </label>

                  <textarea
                    className={`${inp} min-h-20`}
                    placeholder="Enter the answer..."
                    value={faq.answer || ''}
                    onChange={e =>
                      updateFaq(i, 'answer', e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <Btn
          type="button"
          variant="s"
          className="mt-3"
          onClick={addFaq}
        >
          + Add product FAQ
        </Btn>
      </Card>

    </div>
  )
}
