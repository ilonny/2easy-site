type TOtelProfile = {
  id?: number;
  studentId?: number;
  isStudent?: boolean;
  login?: string;
};

let currentUser: { id: string; login?: string; role: string } | null = null;

export const setOtelUser = (profile?: TOtelProfile | null) => {
  if (!profile) {
    currentUser = null;
    return;
  }
  if (profile.studentId || profile.isStudent) {
    const id = profile.studentId || profile.id;
    currentUser = id
      ? { id: `student:${id}`, login: profile.login, role: "student" }
      : null;
    return;
  }
  if (profile.id) {
    currentUser = {
      id: `user:${profile.id}`,
      login: profile.login,
      role: "teacher",
    };
    return;
  }
  currentUser = null;
};

export const getOtelUser = () => currentUser;
