import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth-server';
import { canManageProducts } from '@/lib/rbac';
import { uploadProductPhoto, validateProductPhoto } from '@/lib/product-photos';

// Keep supporting editors opened before direct browser uploads were introduced.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'Sign in to upload a photo.' }, { status: 401 });
  if (!canManageProducts(user.role)) {
    return Response.json({ error: 'You need permission to edit products.' }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) {
    return Response.json({ error: 'Choose a photo to upload.' }, { status: 400 });
  }
  const problem = validateProductPhoto(file);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  try {
    return Response.json(await uploadProductPhoto(await createClient(), file));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Please try uploading again.' }, { status: 502 });
  }
}
