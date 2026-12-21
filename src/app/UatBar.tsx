import { redirect } from 'next/navigation';
import { currentUser, endSession, findOrCreateUser, startSession } from '@/lib/auth';
import { personas, uat } from '@/lib/uat';
import { stripeEnabled } from '@/lib/stripe';

async function switchDemo(form: FormData) {
  'use server';
  if (!uat) throw new Error('Demo unavailable.');
  const person = personas.find(p => p.label === form.get('role'));
  if (!person) throw new Error('Unknown demo role.');
  const user = await findOrCreateUser(person.phone, person.name, person.email);
  await endSession();
  await startSession(user.id);
  redirect(person.label === 'Crew' ? '/admin' : '/account');
}

export async function UatBar() {
  const active = await currentUser();
  return (
    <aside style={{ background: '#ffe5a3', color: '#241900', padding: '8px 16px', fontSize: 13 }}>
      <form action={switchDemo} style={{ display:'flex', alignItems:'center', justifyContent:'center', flexWrap:'wrap', gap:8 }}>
        <strong>UAT · Fictional data only</strong>
        <span>Texts logged · {stripeEnabled() ? 'Stripe sandbox' : 'Simulated payments'}</span>
        {personas.map(p => <button key={p.label} type="submit" name="role" value={p.label}
          aria-pressed={active?.phone === p.phone}
          style={{background:active?.phone === p.phone ? '#201c14' : 'transparent', color:active?.phone === p.phone ? 'white' : 'inherit', border:'1px solid #735c29', padding:'7px 12px', cursor:'pointer'}}>
          {p.label}
        </button>)}
      </form>
    </aside>
  );
}
