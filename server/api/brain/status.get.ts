import { brainStatus } from '../../utils/brains'
import { listActivity } from '../../utils/store'

export default defineEventHandler(() => ({
  brains: brainStatus(),
  activity: listActivity(30),
}))
