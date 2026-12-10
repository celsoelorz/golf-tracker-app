import { useEffect } from 'react'
import { CelebrationOverlay } from './components/CelebrationOverlay'
import { SaveErrorBanner } from './components/Feedback'
import { matchPath, useRoutePath } from './lib/router'
import { CourseEditorScreen } from './screens/CourseEditorScreen'
import { CoursesScreen } from './screens/CoursesScreen'
import { HoleScreen } from './screens/HoleScreen'
import { HomeScreen } from './screens/HomeScreen'
import { NewRoundScreen } from './screens/NewRoundScreen'
import { PlayerEditorScreen } from './screens/PlayerEditorScreen'
import { PlayersScreen } from './screens/PlayersScreen'
import { ActiveScorecardScreen, RoundDetailScreen } from './screens/ScorecardScreens'
import { SettingsScreen } from './screens/SettingsScreen'
import { StatDetailScreen } from './screens/StatDetailScreen'
import { isStatPage } from './screens/statPages'
import { StatsScreen } from './screens/StatsScreen'

function Router({ path }: { path: string }) {
  switch (path) {
    case '/':
      return <HomeScreen />
    case '/play':
      return <HoleScreen />
    case '/play/card':
      return <ActiveScorecardScreen />
    case '/rounds/new':
      return <NewRoundScreen />
    case '/courses':
      return <CoursesScreen />
    case '/players':
      return <PlayersScreen />
    case '/stats':
      return <StatsScreen />
    case '/settings':
      return <SettingsScreen />
  }

  const round = matchPath('/rounds/:id', path)
  if (round) return <RoundDetailScreen key={round.id} id={round.id} />
  const course = matchPath('/courses/:id', path)
  if (course) return <CourseEditorScreen key={course.id} id={course.id} />
  const player = matchPath('/players/:id', path)
  if (player) return <PlayerEditorScreen key={player.id} id={player.id} />
  const stat = matchPath('/stats/:page', path)
  if (stat && isStatPage(stat.page)) return <StatDetailScreen page={stat.page} />

  return <HomeScreen />
}

function App() {
  const path = useRoutePath()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <>
      <SaveErrorBanner />
      <Router path={path} />
      <CelebrationOverlay />
    </>
  )
}

export default App
