import Icon from '../../components/Icon.tsx'
import Card from './Card.tsx'
import Person from './Person.tsx'
import Rows from './Rows.tsx'

type Props = { name: string; phone: string; email: string | null; mailto: string | null; rows?: [string, string | null][] }

function CustomerCard({ name, phone, email, mailto, rows = [] }: Props) {
  return (
    <Card title="Customer">
      <Person name={name} note={phone} />
      <div className="flex gap-2.5">
        <a href={`tel:${phone.replaceAll(' ', '')}`} className="btn btn-plain flex-1 gap-2">
          <Icon name="phone" size={18} />
          Call
        </a>
        {mailto && (
          <a href={mailto} className="btn btn-plain flex-1 gap-2">
            <Icon name="mail" size={18} />
            Email<span className="visually-hidden"> customer</span>
          </a>
        )}
      </div>
      <Rows rows={[['Email', email], ...rows]} />
    </Card>
  )
}

export default CustomerCard
