import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

// GET /logout — clears the auth cookies and goes to the login page.
// Also used by the index page when the session is no longer valid.
export async function GET() {
  const cookieStore = await cookies();
  cookieStore.delete('jwt');
  cookieStore.delete('rfToken');
  redirect('/login');
}
