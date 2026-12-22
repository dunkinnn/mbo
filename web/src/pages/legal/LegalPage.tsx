import { useEffect, type ReactNode } from 'react'
import CheckoutHeader from '../../components/checkout/CheckoutHeader.tsx'
import StepTitle from '../../components/checkout/StepTitle.tsx'
import '../../components/checkout/checkout.css'

export type Section = { heading: string; body: ReactNode }

type Props = { title: string; intro: string; sections: Section[]; children: ReactNode }

function LegalPage({ title, intro, sections, children }: Props) {
  // The footer link leaves the page scrolled to the bottom.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [title])

  return (
    <div className="book">
      <CheckoutHeader title={title} />
      <main className="mx-auto grid w-full max-w-[760px] gap-8 px-4 py-10 text-[17px] leading-relaxed text-body sm:py-16">
        <div className="grid gap-3 [&_h1]:text-[36px] [&_h1]:text-ink [&_h1]:leading-none sm:[&_h1]:text-[56px]">
          <StepTitle text={title} />
          <p>{intro}</p>
          <p className="text-[15px] text-muted">Last updated 22 December 2026</p>
        </div>
        {sections.map(({ heading, body }) => (
          <section key={heading} className="grid gap-2 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5">
            <h2 className="text-[22px] leading-snug font-bold text-ink">{heading}</h2>
            {body}
          </section>
        ))}
        <p className="border-t border-line pt-6">{children}</p>
      </main>
    </div>
  )
}

export default LegalPage
