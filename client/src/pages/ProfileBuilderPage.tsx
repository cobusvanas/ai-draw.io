import { useParams, useNavigate } from 'react-router-dom';
import { ProjectBuilderPage } from '../components/project-builder/ProjectBuilderPage';

export function ProfileBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return (
    <ProjectBuilderPage
      profileId={id}
      onNewProfileCreated={(newId) =>
        navigate(`/app/profiles/${newId}`, { replace: true })
      }
      onBack={() => navigate('/app/profiles')}
    />
  );
}
