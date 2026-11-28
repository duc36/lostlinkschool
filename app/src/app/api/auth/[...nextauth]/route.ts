/**
 * src/app/api/auth/[...nextauth]/route.ts
 *
 * Toàn bộ endpoint của Auth.js — /api/auth/signin, /callback, /session,
 * /csrf, /signout — đều đi qua đúng một file này. `[...nextauth]` là catch-all
 * segment: nó khớp với mọi đường dẫn con phía sau /api/auth/.
 *
 * File chỉ có hai dòng vì Auth.js đã đóng gói sẵn handler cho GET và POST.
 */

import { handlers } from '@/server/auth'

export const { GET, POST } = handlers
