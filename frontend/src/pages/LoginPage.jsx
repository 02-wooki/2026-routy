import { useEffect, useState } from 'react';
import { MapPin, Lock, User as UserIcon, ArrowRight } from 'lucide-react';
import logoGlass from '@/assets/images/logo-glass.png';
import bgScreen from '@/assets/images/BG-Screen.png';
import bgMobile from '@/assets/images/BG-Mobile.png';
import '@/LiquidGlass.css';
import { IconInput } from '@/molecules';
import { Button, TextLink } from '@/atoms';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [backgroundImage, setBackgroundImage] = useState(bgScreen);
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => {
      setBackgroundImage(window.innerWidth < 1024 ? bgMobile : bgScreen);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loginHandler = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${import.meta.env.VITE_BASE_API}/auth/login`, {
        email: username,
        password: password,
      });
      if (res.status === 200) {
        const { accessToken, refreshToken, user } = res.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(user));
        navigate('/');
      }
    } catch (error) {
      console.error('Login failed:', error);
    }
  }

  return (
    <>
      <div
        className="min-h-screen flex items-center justify-center"
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}>
        <div className="liquid-glass w-[95vw] max-w-6xl flex rounded-[48px] overflow-hidden h-[80vh] lg:h-[800px]">
          {/* 왼쪽: 히어로 영역 (데스크톱 전용) */}
          <div className="liquid-glass hidden lg:flex flex-1 bg-p500 p-20 flex-col justify-between text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
              <div className="absolute top-10 right-10 w-64 h-64 border-[40px] border-white rounded-full" />
              <div className="absolute bottom-20 left-10 w-96 h-96 border-[60px] border-white rounded-full" />
            </div>

            <div className="relative z-10">
              <img src={logoGlass} alt="Routy CI" className='size-15 lg mb-10' />
              <h1 className="text-6xl font-black tracking-tighter mb-6 leading-tight">
                당신의 여정을<br />가장 아름답게.
              </h1>
              <p className="text-xl text-p100 font-medium max-w-md leading-relaxed">
                Routy와 함께라면 평범한 산책도 특별한 기록이 됩니다. 지금 바로 시작해보세요.
              </p>
            </div>

            <div className="relative z-10">
              <p className="text-sm font-bold uppercase tracking-widest text-p100">Trusted by 10,000+ travelers</p>
            </div>
          </div>

          {/* 오른쪽: 폼 영역 */}
          <div className="flex-1 flex flex-col px-8 py-18 lg:px-20 lg:py-24 justify-between">
            <div className="flex items-center gap-4 mb-12">
              <img src={logoGlass} alt="Routy CI" className='size-10 lg:hidden' />
              <h1 className='text-4xl font-extrabold text-p950 tracking-tight'>Routy.</h1>
            </div>
            <div className="space-y-12">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-gray-800 ">Welcome back</h2>
                <p className="text-xs text-gray-400 font-medium">당신의 여정을 가장 아름답게.</p>
              </div>

              <div className="space-y-8">
                <form className="space-y-4">
                  <IconInput
                    icon={UserIcon}
                    placeholder="Email"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                  <IconInput
                    icon={Lock}
                    placeholder="Password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  {
                    username && password.length >= 8 &&
                    <Button
                      type="submit"
                      size='full'
                      onClick={(e) => { loginHandler(e) }}
                    >
                      로그인
                    </Button>
                  }
                </form>
              </div>
            </div>

            <div>
              <div className="text-center mt-12 flex flex-col gap-3 items-center">
                <TextLink
                  onClick={() => navigate('/register')}
                  className="text-gray-400 text-sm font-bold hover:text-blue-600 transition-colors underline underline-offset-4"
                >
                  계정이 없으신가요? 회원가입
                </TextLink>
                <button
                  // onClick={handlePasswordReset}
                  className="text-gray-400 text-sm font-bold hover:text-blue-600 transition-colors underline underline-offset-4">
                  비밀번호를 잊으셨나요?
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LoginPage;
