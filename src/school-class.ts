import { useLocalSearchParams } from 'expo-router'
import { classLabel, type SchoolClass, type Subject } from './api/models'
import { useLoad } from './data'
import { useWho } from './session'

/** The class in the address of the page, and what this person may do in it. */
export function useClass() {
  const { classId } = useLocalSearchParams<{ classId: string }>()
  const who = useWho()
  const classes = useLoad<SchoolClass[]>(who.office || who.teacher ? '/classes' : null)
  const found = classes.data?.find((c) => c.id === classId)
  const mine = who.teacher ? (found?.teachers.filter((t) => t.teacherId === who.userId) ?? []) : []
  const leads = mine.some((t) => !t.subjectId)
  // The class teacher marks every subject of the class. A subject teacher marks only their own.
  const all = useLoad<Subject[]>(leads && !found?.subjects.length ? '/subjects' : null).data
  const subjects: Subject[] = leads ? (found?.subjects.length ? found.subjects : all ?? []) : mine.map((t) => ({ id: t.subjectId!, name: t.subjectName! }))
  return {
    classId, classes, found, leads, marks: mine.length > 0, subjects,
    name: found ? classLabel(found) : 'Class',
  }
}
