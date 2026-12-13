import { useParams } from 'react-router';

// Temporary version: filled in on the next step.
export default function CoursePage() {
  const { id } = useParams();
  return <h1>Course {id}</h1>;
}
