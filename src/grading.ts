import type { Grading } from './api/models'
import { useLoad } from './data'

/** How this school marks. The head can change it on the Grades page. */
export const useGrading = () => useLoad<Grading>('/school/grading')
