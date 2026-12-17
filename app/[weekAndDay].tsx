import SpecificDayPage from '@/pages/specificDay';
import { useLocalSearchParams } from 'expo-router';

export default function SpecificDay() {
  const { weekAndDay } = useLocalSearchParams<{ weekAndDay: string }>();
  const [week, day] = weekAndDay.split('-');

  return <SpecificDayPage week={Number(week)} day={Number(day)} />;
}
