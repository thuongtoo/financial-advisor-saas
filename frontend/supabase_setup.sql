-- 1. Create User Profiles Table
-- Gắn cứng vào bảng auth.users mặc định của Supabase
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  full_name TEXT,
  risk_tolerance TEXT DEFAULT 'moderate',
  ai_opt_in BOOLEAN DEFAULT true
);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Tự động sinh Profile khi có User đăng ký mới
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==========================================
-- 2. Create Portfolios Table
CREATE TABLE public.portfolios (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;
-- Cho phép User toàn quyền (CRUD) trên các Portfolio mà họ tạo ra (auth.uid() khớp với user_id)
CREATE POLICY "Users can manage own portfolios" ON public.portfolios 
  FOR ALL USING (auth.uid() = user_id);

-- ==========================================
-- 3. Create Holdings Table (Lữu danh mục mã cổ phiếu đang nắm giữ)
CREATE TABLE public.holdings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  portfolio_id UUID REFERENCES public.portfolios(id) ON DELETE CASCADE NOT NULL,
  ticker TEXT NOT NULL,
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  average_cost NUMERIC NOT NULL CHECK (average_cost >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(portfolio_id, ticker)
);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE public.holdings ENABLE ROW LEVEL SECURITY;
-- Bảo mật xuyên bảng: Bắt buộc user phải sở hữu portfolio_id chứa cái holdings đó mới được quản lý
CREATE POLICY "Users can manage own holdings through portfolio" ON public.holdings 
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.portfolios 
      WHERE id = holdings.portfolio_id AND user_id = auth.uid()
    )
  );

-- ==========================================
-- 4. Create Transactions Table (Tùy chọn: Lưu lại lịch sử Giao dịch Mua/Bán)
CREATE TYPE transaction_type AS ENUM ('buy', 'sell');

CREATE TABLE public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  portfolio_id UUID REFERENCES public.portfolios(id) ON DELETE CASCADE NOT NULL,
  ticker TEXT NOT NULL,
  action transaction_type NOT NULL,
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  price NUMERIC NOT NULL CHECK (price > 0),
  transaction_date TIMESTAMPTZ DEFAULT NOW()
);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
-- Áp dụng lớp rào chắn RLS xuyên bảng như Holdings
CREATE POLICY "Users can manage own transactions through portfolio" ON public.transactions 
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.portfolios 
      WHERE id = transactions.portfolio_id AND user_id = auth.uid()
    )
  );
