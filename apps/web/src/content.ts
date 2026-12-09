/**
 * All the words on the website live here, so they can be changed without touching the layout.
 * Replace the sample text with Heart and Soul's own details before going live.
 */

export const site = {
  name: "Heart and Soul Studio",
  tagline: "Take more chances, dance more dances.",
  email: "info@theheartsoul.co.ke",
  phone: "+254 700 000 000", // TODO: real phone number
  location: "Nairobi, Kenya", // TODO: real address
  hours: "Monday to Friday, 7:30 am to 4:30 pm",
};

export const hero = {
  title: "Schools that teach the heart as well as the mind.",
  body: "Heart and Soul runs kindergarten and primary schools offering both the CBC and Cambridge curricula. Small classes, teachers who know every child by name, and parents kept in the loop.",
  primary: "Arrange a visit",
  secondary: "See our curricula",
};

export const curricula = [
  {
    name: "CBC",
    full: "Competency-Based Curriculum",
    summary: "Kenya's national curriculum, built around skills, values and hands-on projects.",
    stages: [
      { level: "Kindergarten", grades: ["PP1", "PP2"] },
      { level: "Primary", grades: ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6"] },
    ],
  },
  {
    name: "Cambridge",
    full: "Cambridge Primary",
    summary: "An international programme with a clear path from early years to secondary school.",
    stages: [
      { level: "Kindergarten", grades: ["Nursery", "Reception"] },
      { level: "Primary", grades: ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Year 6"] },
    ],
  },
];

export const approach = [
  {
    title: "Every child is known",
    body: "Each class has one class teacher who follows the children all year and is the first person parents talk to.",
  },
  {
    title: "Attendance you can see",
    body: "Registers are taken every morning on our attendance system, so the school knows straight away when a child is missing.",
  },
  {
    title: "Learning that feels like play",
    body: "Our youngest learners build early reading, numbers and confidence through stories, music and outdoor time.",
  },
  {
    title: "Parents as partners",
    body: "Regular updates, open meetings with teachers, and a school office that answers when you call.",
  },
];

export const admissions = [
  { title: "Send an enquiry", body: "Tell us your child's age and the curriculum you are interested in, using the form below." },
  { title: "Visit the school", body: "We will invite you to tour the classrooms and meet the head teacher." },
  { title: "Assessment and offer", body: "Your child spends a short, friendly session with a teacher, and we confirm a place." },
  { title: "Join the class", body: "Complete the admission forms and your child is ready for their first day." },
];
