import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const personalitySchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  personName: z.string().min(2, { message: "Name must be at least 2 characters." }),
  relation: z.string().min(2, { message: "Your relation with the person" }),
  gender: z.enum(['male', 'female', 'non-binary', 'other'], {
    required_error: "Please select a gender",
  }),
  isDeceased: z.boolean({
    required_error: "Please specify if the person is deceased or alive",
  }),
  biography: z.string().min(50, { message: "Please provide at least 50 characters of biographical information." }),
  history: z.string().min(50, { message: "Include information about your memories with the person" }),
  personalityTraits: z.object({
    humor: z.number().min(1).max(5),
    expressiveness: z.number().min(1).max(5),
    warmth: z.number().min(1).max(5),
  }),
  memoryTopics: z.object({
    childhood: z.boolean(),
    familyTraditions: z.boolean(),
    career: z.boolean(),
    specialEvents: z.boolean(),
    hobbies: z.boolean(),
  }),
  memoryDetails: z.string().min(100, { message: "Please provide at least 100 characters of memory details." }),
});

type PersonalityFormValues = z.infer<typeof personalitySchema>;

interface ContextFormProps {
  onComplete: (data: PersonalityFormValues) => void;
}

export default function ContextForm({ onComplete }: ContextFormProps) {
  const form = useForm<PersonalityFormValues>({
    resolver: zodResolver(personalitySchema),
    defaultValues: {
      name: "",
      personName:"",
      relation:"",
      gender: "male",
      isDeceased: true,
      biography: "",
      history:"",
      personalityTraits: {
        humor: 3,
        expressiveness: 3,
        warmth: 3,
      },
      memoryTopics: {
        childhood: false,
        familyTraditions: false,
        career: false,
        specialEvents: false,
        hobbies: false,
      },
      memoryDetails: "",
    },
  });

  function onSubmit(values: PersonalityFormValues) {
    onComplete(values);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-xl font-medium text-neutral-800">Basic Information</h3>
            
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Full name of your loved one" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="personName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Your Full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />


             <FormField
              control={form.control}
              name="relation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Relation</FormLabel>
                  <FormControl>
                    <Input placeholder="Your relation with the person" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
           

          <FormField
              control={form.control}
              name="history"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your history with the person </FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Provide your beautiful memories with the person" 
                      className="min-h-[150px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>
                    Include information about your memories with the person
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="non-binary">Non-binary</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isDeceased"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Status</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={(value) => field.onChange(value === 'true')}
                      defaultValue={field.value ? 'true' : 'false'}
                      className="flex flex-col space-y-1"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="true" />
                        </FormControl>
                        <FormLabel className="font-normal">Deceased</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="false" />
                        </FormControl>
                        <FormLabel className="font-normal">Alive</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="biography"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Biography</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Please provide a brief biography including details about their life, personality, and what made them special..." 
                      className="min-h-[150px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>
                    Include information about their background, important life events, and personality.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-medium text-neutral-800">Personality Traits</h3>
            <p className="text-sm text-neutral-600">
              Adjust these sliders to reflect your loved one's personality:
            </p>
            
            <FormField
              control={form.control}
              name="personalityTraits.humor"
              render={({ field }) => (
                <FormItem>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <FormLabel>Humor Level</FormLabel>
                      <span className="text-sm">{field.value}/5</span>
                    </div>
                    <FormControl>
                      <Slider
                        min={1}
                        max={5}
                        step={1}
                        defaultValue={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                      />
                    </FormControl>
                    <div className="flex justify-between text-xs text-neutral-500">
                      <span>More Serious</span>
                      <span>More Humorous</span>
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="personalityTraits.expressiveness"
              render={({ field }) => (
                <FormItem>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <FormLabel>Expressiveness</FormLabel>
                      <span className="text-sm">{field.value}/5</span>
                    </div>
                    <FormControl>
                      <Slider
                        min={1}
                        max={5}
                        step={1}
                        defaultValue={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                      />
                    </FormControl>
                    <div className="flex justify-between text-xs text-neutral-500">
                      <span>More Reserved</span>
                      <span>More Expressive</span>
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="personalityTraits.warmth"
              render={({ field }) => (
                <FormItem>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <FormLabel>Warmth</FormLabel>
                      <span className="text-sm">{field.value}/5</span>
                    </div>
                    <FormControl>
                      <Slider
                        min={1}
                        max={5}
                        step={1}
                        defaultValue={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                      />
                    </FormControl>
                    <div className="flex justify-between text-xs text-neutral-500">
                      <span>More Analytical</span>
                      <span>More Warm</span>
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-medium text-neutral-800">Memory Topics</h3>
            <p className="text-sm text-neutral-600">
              Select topics that your avatar should have memories about:
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="memoryTopics.childhood"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal cursor-pointer">Childhood Stories</FormLabel>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="memoryTopics.familyTraditions"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal cursor-pointer">Family Traditions</FormLabel>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="memoryTopics.career"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal cursor-pointer">Career Memories</FormLabel>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="memoryTopics.specialEvents"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal cursor-pointer">Special Events</FormLabel>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="memoryTopics.hobbies"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal cursor-pointer">Hobbies & Interests</FormLabel>
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="memoryDetails"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Memory Details</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Share specific memories, stories, sayings or details about the selected topics..."
                      className="min-h-[150px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>
                    The more details you provide, the more authentic your avatar's responses will be.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
        
        <div className="flex justify-end">
          <Button type="submit" className="bg-primary hover:bg-primary-dark">
            Continue to Review
          </Button>
        </div>
      </form>
    </Form>
  );
}
