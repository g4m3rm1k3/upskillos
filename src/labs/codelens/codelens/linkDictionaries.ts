// The preset dictionaries for compressed program links (programLink.ts, the `z` parameter).
//
// NEVER EDIT THESE. A link holds only what differs from its language's dictionary, so changing one
// character here breaks every link already shared, silently: it decodes to the wrong text.
// programLink.test.ts checks each one's fingerprint and decodes a stored link to catch exactly that.
// A better dictionary is a new link format: add a new set beside this one and a new parameter (z2),
// and keep reading z with these.
//
// What's in them: words and phrases that most programs in that language use, so even their first
// appearance in a program costs a couple of bytes. Deflate refers back at most 32 KB, and nearer is
// cheaper, so each is short. Words that comments use come first, the language's own text after.
import type { Lang } from './types'

const WORDS = ' the  a  an  is  are  to  of  and  or  in  on  at  it  its  that  this  with  from  for  by  as  be  not  no  so  if  then  than  when  what  where  which  each  every  one  two  first  last  next  same  only  just  can  will  would  must  should  never  always  value  values  number  numbers  list  item  items  name  names  point  points  line  lines  file  program  code  function  call  calls  result  answer  test  check  start  end  time  step  steps  here  there  back  new  set  get  add  make  keep  take  give  use  used  find  read  write  print  run  runs  zero  true false null return  - '

const JS = WORDS + 'const let var function return => console.log(`${}`); for (let i = 0; i < ; i++) {\n  \n}\n if (\n} else {\n while ( .length .push( .map((x) => .filter( .forEach( new Map() new Set() class constructor( this. null undefined true false Math.floor( '

export const LINK_DICTIONARIES_V1: Readonly<Record<Lang, string>> = Object.freeze({
  js: JS,
  ts: JS + ': number : string : boolean interface type  as  : void <T> ',
  py: WORDS + 'import from def class self, self. return None True False print(f"{}") for i in range(len( in : elif else: while  and  or  not  append( .items() .keys() lambda try:\n    except  as  with open( list( dict( int( str( input() __init__(self, if __name__ == "__main__":\n    main()\n',
  cs: WORDS + 'using System;\nusing System.Collections.Generic;\nusing System.Linq;\nnamespace class record struct interface enum public private protected internal static readonly const void int long double float decimal bool string char object var new List<int> Dictionary<string, int> foreach (var  in ) for (int i = 0; i < ; i++)\n{\n    \n}\n return ; if (\n{\n} else\n{\n}\nwhile (Console.ReadLine()Console.Write(Console.WriteLine($"{}");\nConsole.WriteLine(" => new(Math.Sqrt(.Length .Count .Add(.X .Y .Z ',
  cpp: WORDS + '#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\nint main() {\n    \n    return 0;\n}\n std::cout << << std::endl; << "\\n"; std::vector<int> std::string for (int i = 0; i < ; i++) {\n auto& const struct class public: private: void int double bool return if (\n} else {\n while ( .size() .push_back( ',
  c: WORDS + '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    \n    return 0;\n}\n printf("%d\\n", ); for (int i = 0; i < ; i++) {\n struct int char double void return if (\n} else {\n while ( malloc( free( sizeof( NULL ',
  go: WORDS + 'package main\n\nimport (\n\t"fmt"\n)\n\nfunc main() {\n\t\n}\n fmt.Println( fmt.Printf("%d\\n", := for i := 0; i < ; i++ {\n range return if  {\n} else {\n []int{ map[string]int{ struct { func ( append( len( nil ',
})
