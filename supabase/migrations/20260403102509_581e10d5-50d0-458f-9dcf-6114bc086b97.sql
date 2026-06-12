-- Create trigger function to auto-create client + role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_client()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create a client record for self-registered users
  INSERT INTO public.clients (user_id, hotel_name, owner_name, email, status, plan)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'hotel_name', 'My Hotel'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    'trialing',
    'starter'
  );

  -- Assign hotel_owner role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'hotel_owner')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created_client
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user_client();