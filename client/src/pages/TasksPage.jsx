import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getCourses } from '../api/courses.js';

// Temporary version: only checks that the API module + proxy work.
export default function TasksPage() {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCourses().then(setCourses).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;

  return (
    <section>
      <h1>Tasks</h1>
      <ul>
        {courses.map((course) => (
          <li key={course.id}>
            <Link to={`/courses/${course.id}`}>{course.code}: {course.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
