int led;
void setup()
{
 for (led=9; led<14; led++)
{
  pinMode (led,OUTPUT);
  }
 }
 void loop ()
 {
  for (led=9; led<14; led++)
  {
    digitalWrite (led,HIGH);
    delay (100);
    digitalWrite (led,LOW);
  }
  for (led=13; led>9; led--)
 {
  digitalWrite (led,HIGH);
  delay (100);
  digitalWrite (led,LOW);
 }
 }
        
        
