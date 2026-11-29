import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { Chrome, Apple } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { useTranslation } from 'react-i18next'
import { requestPasswordReset } from '@/lib/passwordResetRequest'
import { resendConfirmation } from '@/lib/accountSignup'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const { signIn, signUp, signInWithGoogle, signInWithApple } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation()

  const handleForgot = async () => {
    const addr = email.trim()
    if (!addr) {
      toast({ title: t('auth.page.forgot'), description: t('auth.errors.enterEmailFirst'), variant: 'destructive' })
      return
    }
    setLoading(true)
    const { error } = await requestPasswordReset(addr)
    setLoading(false)
    if (error) toast({ title: t('auth.page.forgot'), description: /rate limit/i.test(error) ? t('auth.errors.rateLimit') : error, variant: 'destructive' })
    else toast({ title: t('auth.page.checkEmail'), description: t('auth.page.resetSent', { email: addr }).replace(/<\/?1>/g, '') })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setUnconfirmed(false)

    const result = isSignUp 
      ? await signUp(email, password)
      : await signIn(email, password)
    const { error } = result

    if (error) {
      if (!isSignUp && /email not confirmed/i.test(error.message)) setUnconfirmed(true)
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    } else if (isSignUp && 'existing' in result && result.existing) {
      setIsSignUp(false)
      toast({
        title: 'This email already has an account',
        description: 'No new account was created. Sign in instead — use Google or Apple if that is how it was made.',
      })
    } else {
      toast(isSignUp
        ? { title: t('auth.page.checkEmail'), description: t('auth.page.confirmSent', { email: email.trim() }).replace(/<\/?1>/g, '') }
        : { title: 'Success', description: 'Signed in successfully!' })
      onClose()
    }
    setLoading(false)
  }

  const handleResend = async () => {
    setLoading(true)
    const { error } = await resendConfirmation(email.trim(), password)
    setLoading(false)
    if (error) {
      toast({ title: 'Error', description: error, variant: 'destructive' })
      return
    }
    setUnconfirmed(false)
    toast({ title: t('auth.page.checkEmail'), description: t('auth.page.confirmSent', { email: email.trim() }).replace(/<\/?1>/g, '') })
  }

  const handleGoogleSignIn = async () => {
    setLoading(true)
    const { error } = await signInWithGoogle()
    if (error) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    }
    setLoading(false)
  }

  const handleAppleSignIn = async () => {
    setLoading(true)
    const { error } = await signInWithApple()
    if (error) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    }
    setLoading(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isSignUp ? 'Sign Up' : 'Sign In'}</DialogTitle>
        </DialogHeader>
        
        {!Capacitor.isNativePlatform() && (
          <div className="space-y-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full"
            >
              <Chrome className="mr-2 h-4 w-4" />
              Continue with Google
            </Button>
            
            <Button
              type="button"
              variant="outline"
              onClick={handleAppleSignIn}
              disabled={loading}
              className="w-full"
            >
              <Apple className="mr-2 h-4 w-4" />
              Continue with Apple
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Or continue with email
                </span>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {!isSignUp && (
            <button type="button" onClick={handleForgot} disabled={loading} className="text-sm text-primary hover:underline">
              {t('auth.page.forgot')}
            </button>
          )}
          {!isSignUp && unconfirmed && (
            <Button type="button" variant="outline" onClick={handleResend} disabled={loading} className="w-full">
              {t('auth.page.resendConfirm')}
            </Button>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Loading...' : (isSignUp ? 'Sign Up' : 'Sign In')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setIsSignUp(!isSignUp)}
            className="w-full"
          >
            {isSignUp ? 'Already have an account? Sign In' : 'Need an account? Sign Up'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default AuthModal;