// The 4 daily time slots, in the order of the day.
// `value` is the key the API uses; `label` is shown to the user.
export const SLOTS = [
  { value: 'morning_fasting', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export function slotLabel(value) {
  return SLOTS.find((slot) => slot.value === value)?.label ?? value;
}

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
