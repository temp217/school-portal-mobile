/** What the backend sends, with the same names as its C# records. Dates without a time are yyyy-mm-dd. */
export type Role = 'Proprietor' | 'Head' | 'Teacher' | 'Office' | 'Gate' | 'Parent'
export type Relationship = 'Mother' | 'Father' | 'Guardian'
export type Gender = 'Female' | 'Male'
export type AttendanceStatus = 'Present' | 'Late' | 'Absent'
export type ScanDirection = 'In' | 'Out'
export type TermName = 'First' | 'Second' | 'Third'

export interface Membership { schoolId: string; name: string; roles: Role[] }
export interface Me { userId: string; fullName: string; phone: string; schools: Membership[] }

export interface Term { id: string; session: string; name: TermName; startsOn: string; endsOn: string; isCurrent: boolean }
export interface Subject { id: string; name: string }
/** subjectId is empty for the class teacher. */
export interface ClassTeacher { id: string; teacherId: string; teacherName: string; subjectId: string | null; subjectName: string | null }
/** No subjects means that the class does every subject of the school. */
export interface SchoolClass { id: string; name: string; arm: string; teachers: ClassTeacher[]; subjects: Subject[] }

export interface StaffMember { memberId: string; userId: string; fullName: string; phone: string; role: Role }
export interface AuditLog { id: string; at: string; userName: string | null; action: string; record: string; details: string | null }
export interface TemporaryPassword { password: string; expiresAt: string }
export interface InviteCode { inviteId: string; code: string; expiresAt: string }
export interface Invite {
  id: string; fullName: string; phone: string; role: Role; studentId: string | null; studentName: string | null
  state: 'Waiting' | 'Accepted' | 'Expired' | 'Cancelled'; canEdit: boolean; expiresAt: string
}

export interface Student {
  id: string; admissionNo: string; firstName: string; lastName: string; dateOfBirth: string | null; gender: Gender | null
  status: 'Active' | 'Left' | 'Finished'; classId: string | null; className: string | null; cardCode: string | null
}
/** newClassName is empty until the pupil has a class this term. */
export interface MoveUpList { lastTerm: string; pupils: { id: string; admissionNo: string; firstName: string; lastName: string; newClassName: string | null }[] }
export interface MovedUp { moved: number; repeating: number; finished: number; skipped: number }
/** A pupil with no class this term. */
export interface UnplacedStudent { id: string; admissionNo: string; firstName: string; lastName: string; lastClassName: string | null; wasInThisClass: boolean }
export interface Parent { parentId: string; fullName: string; phone: string; relationship: Relationship; canPickUp: boolean; consentAt: string | null }
/** Empty until this parent agrees. */
export interface Consent { consentAt: string | null }
/** One wrong row stops the whole file. alreadyAdded rows are skipped, because the pupil is in the school. */
export interface PupilPreview {
  confirmCode: string; canSave: boolean; pupilsToAdd: number; alreadyAdded: number; rowsWithProblems: number
  rows: {
    row: number; admissionNo: string; firstName: string; lastName: string; gender: Gender | null; dateOfBirth: string | null
    alreadyAdded: boolean; problems: string[]
  }[]
}
export interface PupilsSaved { pupilsAdded: number; alreadyAdded: number }
export interface Photo { id: string; link: string; caption: string | null; takenOn: string | null; isHidden: boolean; isMain: boolean }

export interface Scan { scanId: string; studentId: string; studentName: string; className: string | null; direction: ScanDirection; scannedAt: string; isRepeat: boolean }
export interface RegisterRow { studentId: string; studentName: string; status: AttendanceStatus | null; reason: string | null; firstScanIn: string | null }
export interface Register { date: string; confirmedAt: string | null; pupils: RegisterRow[] }
export interface AttendanceDay { date: string; status: AttendanceStatus; reason: string | null }

export interface TestScore { studentId: string; studentName: string; score: number; comment: string | null }
export interface Test { id: string; subjectId: string; subject: string; title: string; maxScore: number; addedAt: string; scores: TestScore[]; parentsCanSee: boolean }
export interface ChildScore { testId: string; subject: string; title: string; score: number; maxScore: number; comment: string | null; addedAt: string }
export interface ScorePreview {
  confirmCode: string; rowsToSave: number; rowsToSkip: number
  sheets: { sheetName: string; problem: string | null; rows: { row: number; name: string; score: number | null; problem: string | null }[] }[]
  missingPupils: { sheetName: string; studentId: string; studentName: string }[]
  /** The sheet with comments and behaviour, in an exam file. */
  notes: { problem: string | null; rows: { row: number; name: string; problem: string | null }[] } | null
}

export interface TermResult {
  /** The class in that term. */
  className: string | null
  termId: string; behaviour: { trait: string; rating: number }[]
  studentId: string; studentName: string; term: string; average: number; testPart: number; state: 'Draft' | 'Approved' | 'Released'
  teacherComment: string | null; headComment: string | null
  lines: { subject: string; testTotal: number; examScore: number | null; total: number | null; grade: string }[]
}
/** The split cannot change once this term has exam scores. */
export interface Grading { testPart: number; examPart: number; grades: { grade: string; from: number }[]; canChangeSplit: boolean }
/** A whole page with the values filled in, ready to print. */
export interface ReportCard { fileName: string; html: string }
/** fileName is empty while the school uses our sample. repeatedIn is the part that a blank belongs to. */
export interface ReportTemplate { fileName: string | null; uploadedAt: string | null; blanks: { name: string; meaning: string; repeatedIn: string | null }[] }
export interface Calculated { pupils: number; missing: { studentName: string; subject: string }[] }

export interface Notice {
  id: string; title: string; body: string; classId: string | null; needsReply: boolean; sentBy: string; sentAt: string
  myReplies: { studentId: string; answer: boolean }[]
}
export interface NoticeReply { studentId: string; studentName: string; parentName: string; answer: boolean }
export interface Alert { id: string; type: string; title: string; body: string; studentId: string | null; at: string }

export const classLabel = (c: { name: string; arm: string }) => (c.arm ? `${c.name} ${c.arm}` : c.name)
