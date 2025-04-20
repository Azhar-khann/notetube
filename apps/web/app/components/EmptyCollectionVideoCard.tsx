import { cn } from '@/lib/utils';
import { AddCollection } from '@/app/dashboard/(dashboard)/addCollection';
import { AddVideo } from '@/app/dashboard/(dashboard)/[collectionId]/addVideo';

interface EmptyStateSimpleProps {
  type: 'collection' | 'video';
  className?: string;
}

const EmptyCollectionVideoCard = ({ type, className }: EmptyStateSimpleProps) => {


  const config = {
    collection: {
      title: 'No collections yet',
      description: 'Create your first collection to organize your learning materials',
    },
    video: {
      title: 'No videos in this collection',
      description: 'Add your first YouTube video to start learning',
    }
  };

  const { title, description } = config[type];

  return (
    <div className={cn(
      "flex flex-col items-center justify-center py-16 px-4 text-center min-h-[300px]",
      className
    )}>
      <h3 className="text-xl font-medium text-gray-800 mb-2">
        {title}
      </h3>
      
      <p className="text-gray-500 mb-8 max-w-md">
        {description}
      </p>
      
      {type === 'collection' ? (
        <AddCollection />
      ) : (
        <AddVideo />
      )}
    </div>
  );
};

export default EmptyCollectionVideoCard;