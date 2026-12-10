



export interface ValidUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  roleId?: string;
  branchId?: string | null;
  phone?: string | null;
  sessionId?: string;
  expiresAt?: string;
}




export function isValidUser(user: unknown): user is ValidUser {
  const u = user as Record<string, unknown> | null
  return (
    u !== null &&
    typeof u === 'object' &&
    typeof u.id === 'string' &&
    (u.id as string).length > 0 &&
    typeof u.email === 'string' &&
    (u.email as string).includes('@')
  );
}




const PROBLEMATIC_IDS = [
  "03f55ee8-2d59-425b-965f-e98598f3e285",
  "38857a1e-ea1e-4111-9a7e-10fe77eba085"
];




const FALLBACK_USER_ID = "eb1a4127-a188-40f1-85fd-1445ffa89bfb";




export function correctProblematicUserId(user: ValidUser): ValidUser {
  if (PROBLEMATIC_IDS.includes(user.id)) {
    return {
      ...user,
      id: FALLBACK_USER_ID
    };
  }
  return user;
}




export function validateAndCleanUserData(storedUserData: string | null): ValidUser | null {
  if (!storedUserData) {
    return null;
  }

  try {
    const parsedUser = JSON.parse(storedUserData);

    if (!isValidUser(parsedUser)) {
      return null;
    }


    const correctedUser = correctProblematicUserId(parsedUser);


    if (correctedUser.id !== parsedUser.id) {
      return correctedUser;
    }

    return parsedUser;
  } catch  {
    return null;
  }
}




export function clearInvalidUserData(): void {
  try {
    const storedUser = localStorage.getItem("currentUser");
    const validUser = validateAndCleanUserData(storedUser);

    if (!validUser) {
      localStorage.removeItem("currentUser");
    } else if (storedUser && validUser.id !== JSON.parse(storedUser).id) {
      localStorage.setItem("currentUser", JSON.stringify(validUser));
    }
  } catch  {
    localStorage.removeItem("currentUser");
  }
}
