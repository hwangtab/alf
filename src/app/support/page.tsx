import type { Metadata } from 'next';

const SUBSCRIBE_URL = 'https://studionol.co.kr/ko/artists/art-liberation-front';

export const metadata: Metadata = {
  title: '회원 가입',
  description: '예술해방전선 정기 회원이 되어 예술로 저항하고 연대하는 활동을 함께 만들어 가세요. 매월 정기 구독으로 활동을 함께 만들어 가실 수 있습니다.',
  alternates: { canonical: '/support' },
  openGraph: {
    title: '회원 가입 | 예술해방전선',
    description: '예술해방전선 정기 회원이 되어 예술로 저항하고 연대하는 활동을 함께 만들어 가세요.',
    url: 'https://alf.seoul.kr/support',
    siteName: '예술해방전선',
    locale: 'ko_KR',
    type: 'website',
    images: [{ url: '/images/social-thumbnail.webp', width: 1200, height: 630, alt: '예술해방전선 회원 가입' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '회원 가입 | 예술해방전선',
    description: '예술해방전선 정기 회원이 되어 예술로 저항하고 연대하는 활동을 함께 만들어 가세요.',
    images: ['/images/social-thumbnail.webp'],
  },
};

export default function SupportPage() {
  return (
    <div className="container mx-auto pt-28 pb-20 px-4">
      <div className="max-w-2xl mx-auto">
        {/* 헤더 */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white font-giants-inline animate-fade-in-up mb-6">
            회원 가입
          </h1>
          <p className="text-neutral-300 leading-relaxed text-lg">
            예술해방전선은 정기 회원의 회비로 운영됩니다.
          </p>
        </div>

        {/* 안내 */}
        <div className="grid md:grid-cols-3 gap-4 mb-12">
          {[
            { icon: '💳', title: '정기 구독', desc: '스튜디오 놀에서 카드를 등록하면 첫 달치가 바로 결제되고, 이후 매월 같은 날 자동 결제됩니다.' },
            { icon: '📬', title: '활동 보고 수신', desc: '매달 예술해방전선의 활동 보고 뉴스레터를 받으실 수 있습니다.' },
            { icon: '✊', title: '연대', desc: '정기 회원이 되어 예술로 저항하고 소외된 이들과 연대하는 활동의 일원이 됩니다.' },
          ].map((item) => (
            <div key={item.title} className="bg-neutral-800/50 border border-neutral-700 rounded-xl p-5 text-center">
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="text-white font-semibold mb-2">{item.title}</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* 구독 안내 */}
        <div className="bg-neutral-900/60 border border-neutral-700 rounded-2xl p-6 md:p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">스튜디오 놀에서 구독하기</h2>
          <p className="text-neutral-300 leading-relaxed mb-2">
            토스페이먼츠 카드 정기결제로 매월 후원하실 수 있습니다.
          </p>
          <p className="text-sm text-neutral-400 mb-6">
            월 5,000원 · 10,000원 · 30,000원 · 50,000원 중에서 선택할 수 있고, 해지는 언제든 가능합니다.
          </p>
          <a
            href={SUBSCRIBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-full bg-primary-red hover:bg-red-700 text-white font-bold py-4 px-8 rounded-lg transition-colors duration-200 text-base"
          >
            스튜디오 놀에서 구독하기
          </a>
          <p className="text-xs text-neutral-500 leading-relaxed mt-4">
            카드 자동결제 대신 PayPal·계좌·간편결제로 매달 내고 싶으시면{' '}
            <a href="https://open.kakao.com/me/Alfseoul" target="_blank" rel="noopener noreferrer" className="text-primary-red hover:underline">
              카카오톡
            </a>
            으로 알려 주세요. 매달 결제 링크를 보내 드립니다.
          </p>
        </div>

        {/* 문의 */}
        <p className="text-center text-sm text-neutral-500 mt-8">
          문의사항은{' '}
          <a href="mailto:alf.seoul.kr@gmail.com" className="text-primary-red hover:underline">
            alf.seoul.kr@gmail.com
          </a>
          {' '}또는{' '}
          <a href="https://open.kakao.com/me/Alfseoul" target="_blank" rel="noopener noreferrer" className="text-primary-red hover:underline">
            카카오톡 오픈채팅
          </a>
          으로 연락해 주세요.
        </p>
      </div>
    </div>
  );
}
